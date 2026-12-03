import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase-server';
import { sanitizeInput } from '@/lib/security';

export async function GET(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filePath = sanitizeInput(searchParams.get('path'), 255);
  if (!filePath || filePath.includes('..')) {
    return NextResponse.json({ error: 'Caminho de arquivo inválido.' }, { status: 400 });
  }

  const { data, error } = await auth.supabase.storage
    .from('quote-files')
    .createSignedUrl(filePath, 120);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'Arquivo não encontrado.' }, { status: 404 });
  }

  return NextResponse.json({ url: data.signedUrl });
}
