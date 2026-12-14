import { createServerClient } from '@supabase/ssr';
import type { User } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';

const SUPABASE_URL =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

function isAuthorizedAdmin(user: User | null): boolean {
    if (!user) return false;
    if (user.app_metadata?.role === 'admin') return true;
    return typeof user.email === 'string' && user.email.toLowerCase().endsWith('@aa.com');
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Fast-path: public portfolio and public tracking routes need zero auth overhead
    const isProtectedApi = pathname.startsWith('/api/media') || pathname.startsWith('/api/revalidate');
    const isDashboardRoute = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

    if (!isProtectedApi && !isDashboardRoute) {
        return NextResponse.next();
    }

    let response = NextResponse.next({ request });

    const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
                response = NextResponse.next({ request });
                cookiesToSet.forEach(({ name, value, options }) => {
                    response.cookies.set(name, value, options);
                });
            },
        },
    });

    const { data: { user } } = await supabase.auth.getUser();
    const isAdmin = isAuthorizedAdmin(user);

    if (isProtectedApi) {
        if (!isAdmin) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return response;
    }

    if (pathname === '/dashboard/login') {
        if (isAdmin) {
            return NextResponse.redirect(new URL('/dashboard', request.url));
        }
        return response;
    }

    if (!isAdmin) {
        return NextResponse.redirect(new URL('/dashboard/login', request.url));
    }

    return response;
}

export const config = {
    matcher: ['/dashboard/:path*', '/api/media/:path*', '/api/revalidate'],
};
