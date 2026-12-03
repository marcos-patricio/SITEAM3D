import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase-server';
import { checkRateLimit, getClientIp, isValidEmail, sanitizeInput } from '@/lib/security';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB
const ALLOWED_EXTENSIONS = new Set(['stl', 'obj', '3mf', 'pdf', 'png', 'jpg', 'jpeg', 'webp']);

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`quote:${ip}`, 8, 60000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Muitas solicitações. Aguarde um minuto e tente novamente.' },
        { status: 429 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let name = '';
    let whatsapp = '';
    let email = '';
    let categorySlug = '';
    let quantity = '1';
    let deadline = '';
    let description = '';
    let uploadedFile: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      name = sanitizeInput(formData.get('name'), 120);
      whatsapp = sanitizeInput(formData.get('whatsapp'), 30);
      email = sanitizeInput(formData.get('email'), 120);
      categorySlug = sanitizeInput(formData.get('category_slug'), 80);
      quantity = sanitizeInput(formData.get('quantity') || '1', 40) || '1';
      deadline = sanitizeInput(formData.get('deadline'), 120);
      description = sanitizeInput(formData.get('description'), 2000);
      const fileEntry = formData.get('file');
      if (fileEntry instanceof File && fileEntry.size > 0) {
        uploadedFile = fileEntry;
      }
    } else {
      const body = await request.json().catch(() => null);
      if (!body) {
        return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
      }
      name = sanitizeInput(body.name, 120);
      whatsapp = sanitizeInput(body.whatsapp, 30);
      email = sanitizeInput(body.email, 120);
      categorySlug = sanitizeInput(body.category_slug, 80);
      quantity = sanitizeInput(body.quantity || '1', 40) || '1';
      deadline = sanitizeInput(body.deadline, 120);
      description = sanitizeInput(body.description, 2000);
    }

    if (name.length < 2) {
      return NextResponse.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    }
    if (whatsapp.replace(/\D/g, '').length < 8) {
      return NextResponse.json({ error: 'Informe um número de WhatsApp válido.' }, { status: 400 });
    }
    if (description.length < 10) {
      return NextResponse.json(
        { error: 'Descreva a peça com pelo menos 10 caracteres (medidas, uso ou referência).' },
        { status: 400 }
      );
    }
    if (email && !isValidEmail(email)) {
      return NextResponse.json({ error: 'E-mail informado é inválido.' }, { status: 400 });
    }

    const referenceCode = `ORC-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .substring(2, 5)
      .toUpperCase()}`;

    const adminClient = createSupabaseAdminClient();
    const publicClient = await createSupabaseServerClient();

    let filePath: string | null = null;
    let fileName: string | null = null;

    if (uploadedFile) {
      if (uploadedFile.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: 'Arquivo muito grande. O limite máximo é de 15 MB.' },
          { status: 400 }
        );
      }

      const rawName = sanitizeInput(uploadedFile.name, 120);
      const ext = (rawName.split('.').pop() || '').toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json(
          { error: 'Formato não suportado. Use STL, OBJ, 3MF, PDF ou imagem (PNG/JPG/WEBP).' },
          { status: 400 }
        );
      }

      if (adminClient) {
        await adminClient.storage.createBucket('quote-files', { public: false }).catch(() => {});
        const storagePath = `${new Date().toISOString().slice(0, 10)}/${referenceCode}.${ext}`;
        const arrayBuffer = await uploadedFile.arrayBuffer();
        const { error: uploadError } = await adminClient.storage
          .from('quote-files')
          .upload(storagePath, arrayBuffer, {
            contentType: uploadedFile.type || 'application/octet-stream',
            upsert: false,
          });

        if (!uploadError) {
          filePath = storagePath;
          fileName = rawName;
        }
      }
    }

    const dbClient = adminClient || publicClient;
    const { data, error } = await dbClient
      .from('quotes')
      .insert({
        reference_code: referenceCode,
        name,
        whatsapp,
        email: email || null,
        category_slug: categorySlug || null,
        quantity,
        deadline: deadline || null,
        description,
        file_path: filePath,
        file_name: fileName,
        status: 'novo',
      })
      .select('id, reference_code')
      .maybeSingle();

    if (error) {
      console.error('Quote insert error:', error.message);
      return NextResponse.json(
        { error: 'Não foi possível salvar seu orçamento no banco de dados.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      id: data?.id || null,
      referenceCode,
      fileAttached: Boolean(filePath),
    });
  } catch (error) {
    console.error('Error in POST /api/quotes:', error);
    return NextResponse.json({ error: 'Erro interno ao enviar orçamento.' }, { status: 500 });
  }
}
