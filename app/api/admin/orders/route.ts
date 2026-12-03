import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase-server';
import { isValidUUID } from '@/lib/security';

const ALLOWED_ORDER_STATUSES = new Set([
  'iniciado pelo site',
  'aguardando confirmação',
  'confirmado',
  'em produção',
  'pronto',
  'enviado',
  'entregue',
  'cancelado',
]);

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { data, error } = await auth.supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data || [] });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !isValidUUID(body.id) || !ALLOWED_ORDER_STATUSES.has(body.status)) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from('orders')
    .update({ status: body.status })
    .eq('id', body.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (data?.sale_id) {
    await auth.supabase
      .from('sales')
      .update({ sale_status: body.status })
      .eq('id', data.sale_id);
  }

  return NextResponse.json({ order: data });
}
