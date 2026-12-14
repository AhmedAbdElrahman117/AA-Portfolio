import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { maskIpAddress, clampText } from '@/lib/security';

const SUPABASE_URL =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getBrowserName(ua: string): string {
    if (/Edg\//i.test(ua)) return 'Edge';
    if (/OPR\/|Opera/i.test(ua)) return 'Opera';
    if (/Firefox\//i.test(ua)) return 'Firefox';
    if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome';
    if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
    if (/MSIE|Trident\//i.test(ua)) return 'IE';
    return 'Unknown';
}

function getDeviceType(ua: string): 'Desktop' | 'Mobile' | 'Tablet' {
    if (/iPad|Tablet/i.test(ua)) return 'Tablet';
    if (/Mobile|Android|iPhone|iPod/i.test(ua)) return 'Mobile';
    return 'Desktop';
}

function decodeHeader(value: string | null): string {
    if (!value) return 'Unknown';
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json().catch(() => null)) as {
            id?: string;
            referrer?: string;
        } | null;

        const visitorId = body?.id && UUID_RE.test(body.id) ? body.id : crypto.randomUUID();
        const ua = clampText(request.headers.get('user-agent') || '', 512, '');
        const forwarded = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
        const rawIp = forwarded.split(',')[0]?.trim() || 'Unknown';

        const country = clampText(decodeHeader(request.headers.get('x-vercel-ip-country')), 100);
        const city = clampText(decodeHeader(request.headers.get('x-vercel-ip-city')), 100);
        const region = clampText(decodeHeader(request.headers.get('x-vercel-ip-country-region')), 100);
        const org = clampText(decodeHeader(request.headers.get('x-vercel-ip-as-number')), 160);

        const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
        });

        const { error } = await supabase.from('visitors').insert({
            id: visitorId,
            timestamp: new Date().toISOString(),
            ip: maskIpAddress(rawIp),
            country,
            city,
            region,
            isp: org,
            org,
            browser: getBrowserName(ua),
            device_type: getDeviceType(ua),
            user_agent: ua,
            referrer: clampText(body?.referrer || 'Direct', 512, 'Direct'),
            duration: 0,
        });

        if (error) {
            return NextResponse.json({ ok: false }, { status: 429 });
        }

        return NextResponse.json({ ok: true, id: visitorId }, { status: 200 });
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 });
    }
}
