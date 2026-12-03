import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const next = requestUrl.searchParams.get('next') ?? '/admin';
  
  // Tenta pegar o host real dos headers (mais confiável em proxies)
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const protocol = request.headers.get('x-forwarded-proto') || 'https';
  const origin = host ? `${protocol}://${host}` : requestUrl.origin;

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.delete({ name, ...options });
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      const session = user ? { user } : null;
      const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'marcos.patricio1998@gmail.com').toLowerCase().trim();
      
      const xForwardedFor = request.headers.get('x-forwarded-for');
      const xRealIp = request.headers.get('x-real-ip');
      const xClientIp = request.headers.get('x-client-ip');
      const ip = xRealIp || xClientIp || (xForwardedFor ? xForwardedFor.split(',')[0] : 'Unknown');
      
      const userAgent = request.headers.get('user-agent') || 'Unknown';

      if (session?.user.email?.toLowerCase().trim() === adminEmail) {
        // Log successful login
        await supabase.from('login_logs').insert({
          email: session.user.email,
          success: true,
          ip_address: ip.trim(),
          user_agent: userAgent,
        });
        return NextResponse.redirect(`${origin}${next}`);
      } else {
        // Log unauthorized attempt
        if (session?.user.email) {
          await supabase.from('login_logs').insert({
            email: session.user.email,
            success: false,
            ip_address: ip.trim(),
            user_agent: userAgent,
          });
        }
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/admin/login?error=unauthorized`);
      }
    } else {
      // Log auth error
      const xForwardedFor = request.headers.get('x-forwarded-for');
      const xRealIp = request.headers.get('x-real-ip');
      const ip = xRealIp || (xForwardedFor ? xForwardedFor.split(',')[0] : 'Unknown');
      const userAgent = request.headers.get('user-agent') || 'Unknown';
      await supabase.from('login_logs').insert({
        email: 'Auth Error',
        success: false,
        ip_address: ip.trim(),
        user_agent: userAgent,
      });
    }
  }

  return NextResponse.redirect(`${origin}/admin/login?error=auth_failed`);
}
