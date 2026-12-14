import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedAdminUser } from '@/lib/supabase/server';

const PUBLIC_ID_REGEX = /^portfolio\/[a-zA-Z0-9_-]{4,120}$/;

function extractSafePublicId(cloudinaryUrl: unknown, cloudName: string): string | null {
    if (typeof cloudinaryUrl !== 'string') return null;
    try {
        const parsed = new URL(cloudinaryUrl);
        if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') return null;
        if (!parsed.pathname.startsWith(`/${cloudName}/`)) return null;

        const uploadMarker = '/upload/';
        const idx = parsed.pathname.indexOf(uploadMarker);
        if (idx === -1) return null;

        let tail = parsed.pathname.slice(idx + uploadMarker.length);
        tail = tail.replace(/^v\d+\//, '');
        const publicId = tail.replace(/\.[^/.]+$/, '');
        return PUBLIC_ID_REGEX.test(publicId) ? publicId : null;
    } catch {
        return null;
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await getVerifiedAdminUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'db2hsfkzd';
        const apiKey = process.env.CLOUDINARY_API_KEY;
        const apiSecret = process.env.CLOUDINARY_API_SECRET;

        if (!apiKey || !apiSecret) {
            return NextResponse.json(
                { error: 'Server missing CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET environment variables.' },
                { status: 500 }
            );
        }

        const body = (await request.json().catch(() => null)) as { link?: string } | null;
        const publicId = extractSafePublicId(body?.link, cloudName);
        if (!publicId) {
            return NextResponse.json({ error: 'Invalid Cloudinary asset URL.' }, { status: 400 });
        }

        const timestamp = Math.floor(Date.now() / 1000);
        const signature = createHash('sha1')
            .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
            .digest('hex');

        const formData = new FormData();
        formData.append('public_id', publicId);
        formData.append('timestamp', String(timestamp));
        formData.append('api_key', apiKey);
        formData.append('signature', signature);

        const cloudRes = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
            { method: 'POST', body: formData }
        );

        if (!cloudRes.ok) {
            return NextResponse.json({ error: 'Cloudinary delete failed.' }, { status: 502 });
        }

        return NextResponse.json({ deleted: true }, { status: 200 });
    } catch {
        return NextResponse.json({ error: 'Unexpected delete error.' }, { status: 500 });
    }
}
