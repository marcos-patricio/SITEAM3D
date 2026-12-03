import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase-server';
import { checkRateLimit, getClientIp, isValidEmail, isValidUUID, sanitizeAlphaNumeric, sanitizeInput } from '@/lib/security';
import { calculateOrderTotals, getProductUnitPrice } from '@/lib/pricing';
import { buildOrderWhatsAppMessage, buildWhatsAppLink } from '@/lib/whatsapp';
import { DEFAULT_SITE_SETTINGS } from '@/lib/constants';
import { OrderItemSnapshot, Product, ProductVariation, StoreSettings } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`order:${ip}`, 10, 60000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Muitas tentativas em sequência. Aguarde alguns instantes.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: 'Seu carrinho está vazio.' }, { status: 400 });
    }

    const customerName = sanitizeInput(body.customerName, 120);
    const customerWhatsapp = sanitizeInput(body.customerWhatsapp, 30);
    const customerEmail = body.customerEmail && isValidEmail(body.customerEmail) ? sanitizeInput(body.customerEmail, 120) : '';
    const cep = sanitizeInput(body.cep, 12);
    const city = sanitizeInput(body.city, 120);
    const notes = sanitizeInput(body.notes, 600);
    const couponCodeInput = body.couponCode ? sanitizeAlphaNumeric(body.couponCode, 40) : '';
    const deliveryMode: 'retirada' | 'frete_fixo' | 'sob_consulta' =
      body.deliveryMode === 'retirada' || body.deliveryMode === 'frete_fixo'
        ? body.deliveryMode
        : 'sob_consulta';
    const paymentMethod = body.paymentMethod === 'pix' ? 'pix' : 'whatsapp';

    if (customerName.length < 2) {
      return NextResponse.json({ error: 'Informe seu nome para continuar.' }, { status: 400 });
    }
    if (customerWhatsapp.replace(/\D/g, '').length < 8) {
      return NextResponse.json({ error: 'Informe um WhatsApp válido.' }, { status: 400 });
    }

    const dbClient = createSupabaseAdminClient() || (await createSupabaseServerClient());

    const productIds = Array.from(
      new Set(
        body.items
          .map((i: any) => i?.product_id || i?.id)
          .filter((id: unknown): id is string => typeof id === 'string' && isValidUUID(id))
      )
    );

    if (productIds.length === 0) {
      return NextResponse.json({ error: 'Nenhum produto válido informado.' }, { status: 400 });
    }

    const [{ data: productsData, error: productsError }, { data: settingsRow }] = await Promise.all([
      dbClient.from('products').select('*').in('id', productIds).eq('active', true),
      dbClient.from('store_settings').select('*').maybeSingle(),
    ]);

    if (productsError || !productsData || productsData.length === 0) {
      return NextResponse.json({ error: 'Produtos não encontrados no catálogo.' }, { status: 400 });
    }

    const productMap = new Map<string, Product>();
    (productsData as Product[]).forEach((p) => productMap.set(p.id, p));

    const settings: StoreSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...(settingsRow || {}),
    };

    const authoritativeItems: OrderItemSnapshot[] = [];
    let subtotal = 0;
    let hasOnRequest = false;

    for (const rawItem of body.items.slice(0, 40)) {
      const productId = rawItem?.product_id || rawItem?.id;
      const product = productMap.get(productId);
      if (!product) continue;

      if (product.out_of_stock) {
        return NextResponse.json(
          { error: `O produto "${product.name}" está esgotado no momento.` },
          { status: 400 }
        );
      }

      const qty = Math.max(1, Math.min(99, Math.floor(Number(rawItem.quantity) || 1)));

      if (typeof product.stock_quantity === 'number' && product.in_stock && !product.made_to_order && qty > product.stock_quantity) {
        return NextResponse.json(
          { error: `Quantidade indisponível para "${product.name}". Estoque atual: ${product.stock_quantity}.` },
          { status: 400 }
        );
      }

      let matchedVariation: ProductVariation | null = null;
      if (rawItem.variationId && Array.isArray(product.variations)) {
        matchedVariation =
          product.variations.find((v) => v.id === rawItem.variationId && v.active) || null;
      }

      const sizeName = rawItem.size ? sanitizeInput(rawItem.size, 60) : '';
      const unitPrice = getProductUnitPrice(product, {
        variation: matchedVariation,
        sizeName,
      });

      const isOnRequest = unitPrice === null || Boolean(product.on_request);
      if (isOnRequest) hasOnRequest = true;

      const lineSubtotal = isOnRequest || unitPrice === null ? null : Number((unitPrice * qty).toFixed(2));
      if (lineSubtotal !== null) subtotal += lineSubtotal;

      authoritativeItems.push({
        product_id: product.id,
        name: product.name,
        image_url: matchedVariation?.image_url || product.image_url,
        variation_id: matchedVariation?.id || (rawItem.variationId === 'main' ? 'main' : undefined),
        variation_name:
          matchedVariation?.name ||
          (rawItem.variationId === 'main' ? product.main_variation_name : rawItem.variationName ? sanitizeInput(rawItem.variationName, 80) : undefined),
        color: rawItem.color ? sanitizeInput(rawItem.color, 60) : undefined,
        size: sizeName || undefined,
        material: rawItem.material ? sanitizeInput(rawItem.material, 60) : undefined,
        customization: rawItem.customization ? sanitizeInput(rawItem.customization, 400) : undefined,
        quantity: qty,
        unit_price: unitPrice,
        subtotal: lineSubtotal,
        on_request: isOnRequest,
      });
    }

    if (authoritativeItems.length === 0) {
      return NextResponse.json({ error: 'Itens do pedido inválidos.' }, { status: 400 });
    }

    let validCoupon: any = null;
    if (couponCodeInput) {
      const { data: couponRow } = await dbClient
        .from('coupons')
        .select('code, discount_type, discount_value, min_purchase, active, valid_until')
        .eq('code', couponCodeInput)
        .maybeSingle();

      if (couponRow && couponRow.active) {
        const expired = couponRow.valid_until ? new Date(couponRow.valid_until) < new Date() : false;
        if (!expired && subtotal >= (couponRow.min_purchase || 0)) {
          validCoupon = couponRow;
        }
      }
    }

    const totals = calculateOrderTotals({
      subtotal,
      coupon: validCoupon,
      settings,
      deliveryMode,
      applyPixDiscount: paymentMethod === 'pix',
    });

    const referenceCode = `PED-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .substring(2, 5)
      .toUpperCase()}`;

    const adminClient = createSupabaseAdminClient();
    let savedOrderId: string | null = null;
    let savedSaleId: string | null = null;

    if (adminClient) {
      // 1. Upsert/find customer record
      const { data: existingCustomer } = await adminClient
        .from('customers')
        .select('id')
        .eq('whatsapp', customerWhatsapp)
        .maybeSingle();

      let customerId = existingCustomer?.id;
      if (!customerId) {
        const { data: newCustomer } = await adminClient
          .from('customers')
          .insert({
            full_name: customerName,
            whatsapp: customerWhatsapp,
            email: customerEmail || null,
          })
          .select('id')
          .single();
        customerId = newCustomer?.id;
      }

      // 2. Insert ERP Sale snapshot when price is deterministic
      if (customerId) {
        const productSummary = authoritativeItems
          .map((i) => `${i.name} x${i.quantity}`)
          .join(', ')
          .slice(0, 240);

        const { data: newSale } = await adminClient
          .from('sales')
          .insert({
            sale_number: referenceCode,
            customer_id: customerId,
            product_id: authoritativeItems[0]?.product_id || null,
            product_name_snapshot: productSummary,
            product_description_snapshot: notes || null,
            sale_status: 'iniciado pelo site',
            final_sale_price: totals.total ?? totals.subtotal,
            coupon_code: validCoupon?.code || null,
            discount_amount: totals.couponDiscount + totals.pixDiscountAmount,
          })
          .select('id')
          .single();

        savedSaleId = newSale?.id || null;
      }

      // 3. Insert detailed Order record
      const { data: insertedOrder } = await adminClient
        .from('orders')
        .insert({
          reference_code: referenceCode,
          sale_id: savedSaleId,
          customer_name: customerName,
          customer_whatsapp: customerWhatsapp,
          customer_email: customerEmail || null,
          cep: cep || null,
          city: city || null,
          items: authoritativeItems,
          subtotal: totals.subtotal,
          discount_amount: totals.couponDiscount,
          pix_discount_amount: totals.pixDiscountAmount,
          coupon_code: validCoupon?.code || null,
          delivery_mode: deliveryMode,
          shipping_cost: totals.shippingCost,
          total: hasOnRequest ? null : totals.total,
          notes: notes || null,
          status: 'iniciado pelo site',
        })
        .select('id')
        .maybeSingle();

      savedOrderId = insertedOrder?.id || null;

      // 4. Decrement finite stock items
      for (const item of authoritativeItems) {
        const prod = productMap.get(item.product_id);
        if (prod && typeof prod.stock_quantity === 'number' && prod.in_stock) {
          const nextQty = Math.max(0, prod.stock_quantity - item.quantity);
          await adminClient
            .from('products')
            .update({
              stock_quantity: nextQty,
              out_of_stock: nextQty === 0 && !prod.made_to_order,
            })
            .eq('id', prod.id);
        }
      }
    }

    const message = buildOrderWhatsAppMessage({
      referenceCode,
      customerName,
      customerWhatsapp,
      cep,
      city,
      deliveryMode,
      items: authoritativeItems,
      subtotal: totals.subtotal,
      couponCode: validCoupon?.code || null,
      discountAmount: totals.couponDiscount,
      pixDiscountAmount: totals.pixDiscountAmount,
      shippingCost: totals.shippingCost,
      total: hasOnRequest ? null : totals.total,
      notes,
      originUrl: body.originUrl ? sanitizeInput(body.originUrl, 300) : undefined,
    });

    const whatsappUrl = buildWhatsAppLink(settings.whatsapp, message);

    return NextResponse.json({
      success: true,
      orderId: savedOrderId,
      referenceCode,
      totals: {
        ...totals,
        total: hasOnRequest ? null : totals.total,
        hasOnRequest,
      },
      couponApplied: validCoupon?.code || null,
      whatsappMessage: message,
      whatsappUrl,
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Não foi possível registrar o pedido agora. Tente novamente.' },
      { status: 500 }
    );
  }
}
