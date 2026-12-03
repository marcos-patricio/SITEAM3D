import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({
            name,
            value,
            ...options,
          });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.delete(name);
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.delete({
            name,
            ...options,
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const session = user ? { user } : null;
  
  const isAdminPath = request.nextUrl.pathname.startsWith('/admin');
  const isAdminApiPath = request.nextUrl.pathname.startsWith('/api/admin');
  const isLoginPath = request.nextUrl.pathname === '/admin/login';
  const isPublicAdminApi = request.nextUrl.pathname === '/api/admin/log-login';
  const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'marcos.patricio1998@gmail.com').toLowerCase().trim();

  // Protect Admin API routes (except public log endpoint)
  if (isAdminApiPath && !isPublicAdminApi) {
    if (!session || session.user.email?.toLowerCase().trim() !== adminEmail) {
      return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
    }
  }

  // Protect Admin UI Pages
  if (isAdminPath && !isLoginPath) {
    if (!session) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    if (session.user.email?.toLowerCase().trim() !== adminEmail) {
      const supabaseSignOut = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            get(name: string) {
              return request.cookies.get(name)?.value;
            },
            set(name: string, value: string, options: CookieOptions) {
              response.cookies.set({ name, value, ...options });
            },
            remove(name: string, options: CookieOptions) {
              response.cookies.delete({ name, ...options });
            },
          },
        }
      );
      await supabaseSignOut.auth.signOut();
      return NextResponse.redirect(new URL('/admin/login?error=unauthorized', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
