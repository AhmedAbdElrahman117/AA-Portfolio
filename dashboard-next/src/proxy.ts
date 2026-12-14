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
    const { pathname } = request.nextUrl;

    if (pathname.startsWith('/api/media')) {
        if (!isAdmin) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return response;
    }

    if (pathname === '/login') {
        if (isAdmin) {
            return NextResponse.redirect(new URL('/', request.url));
        }
        return response;
    }

    if (!isAdmin) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    return response;
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|icons/|manifest\\.json|favicon\\.ico).*)'],
};
