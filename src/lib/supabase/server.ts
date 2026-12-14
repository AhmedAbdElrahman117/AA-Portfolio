import { createServerClient } from '@supabase/ssr';
import type { User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const SUPABASE_URL =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

export async function createSupabaseServerClient() {
    const cookieStore = await cookies();

    return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                } catch {
                    // Called from a Server Component where setting cookies is handled by proxy.ts
                }
            },
        },
    });
}

export function isAuthorizedAdmin(user: User | null): boolean {
    if (!user) return false;
    if (user.app_metadata?.role === 'admin') return true;
    return typeof user.email === 'string' && user.email.toLowerCase().endsWith('@aa.com');
}

export async function getVerifiedAdminUser(): Promise<User | null> {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !isAuthorizedAdmin(user)) {
        return null;
    }
    return user;
}
