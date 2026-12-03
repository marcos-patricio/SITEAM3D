import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase-server';
import { isValidUUID, sanitizeInput } from '@/lib/security';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { data, error } = await auth.supabase
    .from('projects')
    .select('*')
    .order('order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ projects: data || [] });
}

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !body.title) {
    return NextResponse.json({ error: 'Título do projeto é obrigatório.' }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from('projects')
    .insert({
      title: sanitizeInput(body.title, 160),
      description: body.description ? sanitizeInput(body.description, 1000) : null,
      category: body.category ? sanitizeInput(body.category, 80) : null,
      material: body.material ? sanitizeInput(body.material, 80) : null,
      image_url: body.image_url ? sanitizeInput(body.image_url, 600) : null,
      images: Array.isArray(body.images) ? body.images.map((u: unknown) => sanitizeInput(u, 600)).filter(Boolean) : [],
      order: parseInt(body.order, 10) || 0,
      active: body.active !== false,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ project: data });
}

export async function PUT(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !isValidUUID(body.id) || !body.title) {
    return NextResponse.json({ error: 'Dados de projeto inválidos.' }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from('projects')
    .update({
      title: sanitizeInput(body.title, 160),
      description: body.description ? sanitizeInput(body.description, 1000) : null,
      category: body.category ? sanitizeInput(body.category, 80) : null,
      material: body.material ? sanitizeInput(body.material, 80) : null,
      image_url: body.image_url ? sanitizeInput(body.image_url, 600) : null,
      images: Array.isArray(body.images) ? body.images.map((u: unknown) => sanitizeInput(u, 600)).filter(Boolean) : [],
      order: parseInt(body.order, 10) || 0,
      active: body.active !== false,
    })
    .eq('id', body.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ project: data });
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

  const { error } = await auth.supabase.from('projects').delete().eq('id', id!);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
