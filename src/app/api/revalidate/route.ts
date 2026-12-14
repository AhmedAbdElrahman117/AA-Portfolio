import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getVerifiedAdminUser } from '@/lib/supabase/server';

export async function POST() {
    const user = await getVerifiedAdminUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    revalidatePath('/');
    return NextResponse.json({ revalidated: true }, { status: 200 });
}
