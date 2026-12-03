import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, sanitizeInput, validateLogLoginPayload } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);

    // Rate Limiting: Max 10 attempts per minute to prevent log table flooding
    const rateCheck = checkRateLimit(`login-log:${ip}`, 10, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429 }
      );
    }

    let rawBody;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid payload' },
        { status: 400 }
      );
    }

    const validation = validateLogLoginPayload(rawBody);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error || 'Validation failed' },
        { status: 400 }
      );
    }

    const { email, success, clientIp } = validation;

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Sanitized IP priority
    const resolvedIp = sanitizeInput(clientIp || ip, 45);
    const userAgent = sanitizeInput(request.headers.get('user-agent') || 'Unknown', 255);

    const { error } = await supabase
      .from('login_logs')
      .insert({
        email: sanitizeInput(email, 120),
        success,
        ip_address: resolvedIp,
        user_agent: userAgent,
      });

    if (error) {
      console.error('Database log error:', error.message);
      return NextResponse.json({ success: false }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error logging login attempt:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
