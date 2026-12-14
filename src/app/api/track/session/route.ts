import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { clampText } from '@/lib/security';

const SUPABASE_URL =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_DEVICES = new Set(['Desktop', 'Mobile', 'Tablet']);

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json().catch(() => null)) as {
            visitor_id?: string;
            session_id?: string;
            duration?: number;
            visibility_changes?: number;
            device_type?: string;
        } | null;

        if (!body?.visitor_id || !UUID_RE.test(body.visitor_id)) {
            return NextResponse.json({ ok: false }, { status: 400 });
        }

        const duration = Math.min(86400, Math.max(0, Math.floor(Number(body.duration) || 0)));
        const visibilityChanges = Math.min(5000, Math.max(0, Math.floor(Number(body.visibility_changes) || 0)));
        const deviceType = VALID_DEVICES.has(String(body.device_type)) ? body.device_type : 'Desktop';

        const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
        });

        const { error } = await supabase.from('session_updates').insert({
            visitor_id: body.visitor_id,
            session_id: clampText(body.session_id, 80, 'session'),
            duration,
            visibility_changes: visibilityChanges,
            device_type: deviceType,
            source: 'public_portfolio',
            timestamp: new Date().toISOString(),
        });

        if (error) {
            return NextResponse.json({ ok: false }, { status: 429 });
        }

        return NextResponse.json({ ok: true }, { status: 200 });
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 });
    }
}
