import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { checkRateLimit, getClientIp, validateCouponPayload } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);

    // 1. Rate Limiting: max 15 coupon lookups per minute per IP to prevent brute-forcing
    const rateCheck = checkRateLimit(`coupon:${ip}`, 15, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          valid: false,
          message: 'Muitas tentativas. Aguarde um minuto antes de tentar novamente.',
        },
        { status: 429 }
      );
    }

    // 2. Parse & Validate input
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { valid: false, message: 'Payload inválido.' },
        { status: 400 }
      );
    }

    const validation = validateCouponPayload(body);
    if (!validation.valid) {
      return NextResponse.json(
        { valid: false, message: validation.error || 'Código de cupom inválido.' },
        { status: 400 }
      );
    }

    const { code: cleanCode, cartTotal } = validation;

    // 3. Query ONLY the specific coupon by code
    const { data: coupon, error } = await supabase
      .from('coupons')
      .select('code, discount_type, discount_value, min_purchase, active, valid_until')
      .eq('code', cleanCode)
      .maybeSingle();

    if (error || !coupon) {
      return NextResponse.json({
        valid: false,
        message: 'Cupom inválido ou não encontrado.',
      });
    }

    if (!coupon.active) {
      return NextResponse.json({
        valid: false,
        message: 'Este cupom não está mais ativo.',
      });
    }

    // 4. Validate expiration if present
    if (coupon.valid_until) {
      const expiry = new Date(coupon.valid_until);
      if (!isNaN(expiry.getTime()) && expiry < new Date()) {
        return NextResponse.json({
          valid: false,
          message: 'Este cupom expirou.',
        });
      }
    }

    // 5. Validate minimum purchase amount
    if (coupon.min_purchase && cartTotal < coupon.min_purchase) {
      return NextResponse.json({
        valid: false,
        message: `Valor mínimo para este cupom é de R$ ${coupon.min_purchase.toFixed(2).replace('.', ',')}`,
        min_purchase: coupon.min_purchase,
      });
    }

    // 6. Return ONLY sanitized public coupon details (never leaks internal fields or other coupons)
    return NextResponse.json({
      valid: true,
      coupon: {
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        min_purchase: coupon.min_purchase || 0,
      },
    });
  } catch (error) {
    console.error('Error in coupon validation route:', error);
    return NextResponse.json(
      { valid: false, message: 'Erro ao validar cupom.' },
      { status: 500 }
    );
  }
}
