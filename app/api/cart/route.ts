import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSupabaseAdminClient } from '@/lib/supabase-server';
import { isValidUUID, sanitizeInput } from '@/lib/security';

const COOKIE_NAME = 'am3d_cart_sid';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sid = cookieStore.get(COOKIE_NAME)?.value;
    if (!sid || !isValidUUID(sid)) {
      return NextResponse.json({ items: [] });
    }

    const adminClient = createSupabaseAdminClient();
    if (!adminClient) {
      return NextResponse.json({ items: [] });
    }

    const { data } = await adminClient
      .from('carts')
      .select('items')
      .eq('session_id', sid)
      .maybeSingle();

    return NextResponse.json({ items: Array.isArray(data?.items) ? data.items : [] });
  } catch {
    return NextResponse.json({ items: [] });
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    let sid = cookieStore.get(COOKIE_NAME)?.value;
    if (!sid || !isValidUUID(sid)) {
      sid = crypto.randomUUID();
    }

    const body = await request.json().catch(() => null);
    const items = Array.isArray(body?.items)
      ? body.items.slice(0, 50).map((item: any) => ({
          id: sanitizeInput(item?.id, 64),
          cartItemKey: sanitizeInput(item?.cartItemKey, 200),
          name: sanitizeInput(item?.name, 160),
          price: Number(item?.price) || 0,
          image_url: sanitizeInput(item?.image_url, 500),
          quantity: Math.max(1, Math.min(99, Number(item?.quantity) || 1)),
          on_request: Boolean(item?.on_request),
          selectedColor: item?.selectedColor ? sanitizeInput(item.selectedColor, 60) : undefined,
          selectedSize: item?.selectedSize ? sanitizeInput(item.selectedSize, 60) : undefined,
          selectedMaterial: item?.selectedMaterial ? sanitizeInput(item.selectedMaterial, 60) : undefined,
          customizationText: item?.customizationText ? sanitizeInput(item.customizationText, 400) : undefined,
          selectedVariation: item?.selectedVariation
            ? {
                id: sanitizeInput(item.selectedVariation.id, 64),
                name: sanitizeInput(item.selectedVariation.name, 100),
                image_url: item.selectedVariation.image_url ? sanitizeInput(item.selectedVariation.image_url, 500) : undefined,
                price_override: item.selectedVariation.price_override ? Number(item.selectedVariation.price_override) : undefined,
                active: true,
              }
            : undefined,
        }))
      : [];

    const adminClient = createSupabaseAdminClient();
    if (adminClient) {
      await adminClient
        .from('carts')
        .upsert(
          {
            session_id: sid,
            items,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'session_id' }
        );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(COOKIE_NAME, sid, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
