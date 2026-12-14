import { redirect } from 'next/navigation';
import { getVerifiedAdminUser } from '@/lib/supabase/server';
import DashboardShell from '@/components/dashboard/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
    const user = await getVerifiedAdminUser();
    if (!user) {
        redirect('/dashboard/login');
    }

    return <DashboardShell initialUser={{ id: user.id, email: user.email || '' }} />;
}
