import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase-server';
import { isValidUUID, sanitizeInput } from '@/lib/security';

const ALLOWED_STATUSES = new Set(['novo', 'em análise', 'concluído']);

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { data, error } = await auth.supabase
    .from('quotes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ quotes: data || [] });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !isValidUUID(body.id)) {
    return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
  }

  const updatePayload: Record<string, any> = {};
  if (body.status && ALLOWED_STATUSES.has(body.status)) {
    updatePayload.status = body.status;
  }
  if (body.admin_notes !== undefined) {
    updatePayload.admin_notes = sanitizeInput(body.admin_notes, 1000);
  }

  const { data, error } = await auth.supabase
    .from('quotes')
    .update(updatePayload)
    .eq('id', body.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ quote: data });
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

  const { error } = await auth.supabase.from('quotes').delete().eq('id', id!);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
