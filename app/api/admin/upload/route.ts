import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase-server';
import { sanitizeInput } from '@/lib/security';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  const folder = sanitizeInput(formData?.get('folder') || 'general', 40).replace(/[^a-zA-Z0-9_-]/g, '');

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Arquivo não enviado.' }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: 'O arquivo excede o limite de 10 MB.' }, { status: 400 });
  }

  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const allowed = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'mp4', 'webm']);
  if (!allowed.has(ext)) {
    return NextResponse.json({ error: 'Extensão de mídia não permitida.' }, { status: 400 });
  }

  await auth.supabase.storage.createBucket('images', { public: true }).catch(() => {});

  const filePath = `${folder || 'general'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadError } = await auth.supabase.storage.from('images').upload(filePath, buffer, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = auth.supabase.storage.from('images').getPublicUrl(filePath);

  return NextResponse.json({ url: publicUrl, path: filePath });
}
