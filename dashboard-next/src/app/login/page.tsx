import { redirect } from 'next/navigation';
import { getVerifiedAdminUser } from '@/lib/supabase/server';
import LoginShell from '@/components/dashboard/LoginShell';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
    const user = await getVerifiedAdminUser();
    if (user) {
        redirect('/');
    }

    return <LoginShell />;
}
