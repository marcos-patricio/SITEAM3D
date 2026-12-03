import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase-server';
import { isValidUUID, sanitizeInput } from '@/lib/security';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const [{ data: products, error }, { data: costs }] = await Promise.all([
    auth.supabase.from('products').select('*').order('created_at', { ascending: false }),
    auth.supabase.from('product_costs').select('product_id, cost, updated_at'),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const costMap = new Map<string, number>();
  (costs || []).forEach((c: any) => costMap.set(c.product_id, Number(c.cost)));

  const enriched = (products || []).map((p: any) => ({
    ...p,
    internal_cost: costMap.has(p.id) ? costMap.get(p.id) : null,
  }));

  return NextResponse.json({ products: enriched });
}

function buildProductPayload(body: any) {
  const name = sanitizeInput(body.name, 160);
  const slug =
    sanitizeInput(body.slug, 180) ||
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-') +
      '-' +
      Math.random().toString(36).substring(2, 7);

  return {
    name,
    slug,
    sku: body.sku ? sanitizeInput(body.sku, 60) : null,
    description: body.description ? sanitizeInput(body.description, 1000) : null,
    full_description: body.full_description ? sanitizeInput(body.full_description, 5000) : null,
    features: Array.isArray(body.features)
      ? body.features.map((f: unknown) => sanitizeInput(f, 160)).filter(Boolean)
      : [],
    material: body.material ? sanitizeInput(body.material, 80) : null,
    dimensions: body.dimensions ? sanitizeInput(body.dimensions, 80) : null,
    weight: body.weight ? sanitizeInput(body.weight, 60) : null,
    production_deadline: body.production_deadline ? sanitizeInput(body.production_deadline, 80) : null,
    price: Number(body.price) || 0,
    discount_price: body.discount_price ? Number(body.discount_price) : null,
    promo_price: body.promo_price ? Number(body.promo_price) : null,
    previous_price: body.previous_price ? Number(body.previous_price) : null,
    on_request: Boolean(body.on_request),
    image_url: body.image_url ? sanitizeInput(body.image_url, 600) : null,
    extra_images: Array.isArray(body.extra_images)
      ? body.extra_images.map((u: unknown) => sanitizeInput(u, 600)).filter(Boolean)
      : [],
    category_id: isValidUUID(body.category_id) ? body.category_id : null,
    filters: Array.isArray(body.filters)
      ? body.filters.map((f: unknown) => sanitizeInput(f, 60)).filter(Boolean)
      : [],
    featured: Boolean(body.featured),
    active: body.active !== false,
    main_variation_name: body.main_variation_name ? sanitizeInput(body.main_variation_name, 80) : null,
    variations: Array.isArray(body.variations) ? body.variations : [],
    colors: Array.isArray(body.colors)
      ? body.colors.map((c: unknown) => sanitizeInput(c, 60)).filter(Boolean)
      : [],
    sizes: Array.isArray(body.sizes)
      ? body.sizes
          .filter((s: any) => s && sanitizeInput(s.nome, 60))
          .map((s: any) => ({ nome: sanitizeInput(s.nome, 60), adicional: Number(s.adicional) || 0 }))
      : [],
    materials: Array.isArray(body.materials)
      ? body.materials.map((m: unknown) => sanitizeInput(m, 60)).filter(Boolean)
      : [],
    accepts_customization: Boolean(body.accepts_customization),
    customization_instructions: body.customization_instructions
      ? sanitizeInput(body.customization_instructions, 200)
      : null,
    in_stock: Boolean(body.in_stock),
    stock_quantity:
      body.stock_quantity !== undefined && body.stock_quantity !== null && body.stock_quantity !== ''
        ? Math.max(0, parseInt(body.stock_quantity, 10) || 0)
        : null,
    made_to_order: body.made_to_order !== false,
    out_of_stock: Boolean(body.out_of_stock),
    is_new: Boolean(body.is_new),
    is_promo: Boolean(body.is_promo || (body.promo_price && Number(body.promo_price) > 0)),
    order: parseInt(body.order, 10) || 0,
  };
}

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !body.name) {
    return NextResponse.json({ error: 'Nome do produto é obrigatório.' }, { status: 400 });
  }

  const payload = buildProductPayload(body);
  const { data: created, error } = await auth.supabase
    .from('products')
    .insert([payload])
    .select('*')
    .single();

  if (error || !created) {
    return NextResponse.json({ error: error?.message || 'Erro ao criar produto.' }, { status: 500 });
  }

  if (body.internal_cost !== undefined && body.internal_cost !== null && body.internal_cost !== '') {
    await auth.supabase.from('product_costs').upsert(
      {
        product_id: created.id,
        cost: Number(body.internal_cost) || 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'product_id' }
    );
  }

  return NextResponse.json({ product: created });
}

export async function PUT(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !isValidUUID(body.id)) {
    return NextResponse.json({ error: 'ID de produto inválido.' }, { status: 400 });
  }

  const payload = buildProductPayload(body);
  const { data: updated, error } = await auth.supabase
    .from('products')
    .update(payload)
    .eq('id', body.id)
    .select('*')
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message || 'Erro ao atualizar produto.' }, { status: 500 });
  }

  if (body.internal_cost !== undefined && body.internal_cost !== null && body.internal_cost !== '') {
    await auth.supabase.from('product_costs').upsert(
      {
        product_id: body.id,
        cost: Number(body.internal_cost) || 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'product_id' }
    );
  }

  return NextResponse.json({ product: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
  }

  const { error } = await auth.supabase.from('products').delete().eq('id', id!);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
