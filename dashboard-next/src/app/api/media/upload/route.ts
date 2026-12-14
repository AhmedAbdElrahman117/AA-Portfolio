import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedAdminUser } from '@/lib/supabase/server';

const ALLOWED_FOLDERS = new Set(['portfolio']);
const ALLOWED_MIME_PREFIXES = [
    'data:image/jpeg;base64,',
    'data:image/png;base64,',
    'data:image/webp;base64,',
    'data:image/gif;base64,',
    'data:application/pdf;base64,',
];
const MAX_BODY_BYTES = 14 * 1024 * 1024;

export async function POST(request: NextRequest) {
    try {
        const user = await getVerifiedAdminUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const contentLength = Number(request.headers.get('content-length') || 0);
        if (contentLength > MAX_BODY_BYTES) {
            return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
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

        const body = (await request.json().catch(() => null)) as { file?: string; folder?: string } | null;
        const { file, folder = 'portfolio' } = body || {};

        if (typeof file !== 'string' || !ALLOWED_MIME_PREFIXES.some((p) => file.startsWith(p))) {
            return NextResponse.json({ error: 'Unsupported or unsafe file type.' }, { status: 400 });
        }
        if (!ALLOWED_FOLDERS.has(folder)) {
            return NextResponse.json({ error: 'Invalid target folder.' }, { status: 400 });
        }

        const timestamp = Math.floor(Date.now() / 1000);
        const signature = createHash('sha1')
            .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
            .digest('hex');

        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', folder);
        formData.append('timestamp', String(timestamp));
        formData.append('api_key', apiKey);
        formData.append('signature', signature);

        const resourceType = file.startsWith('data:application/pdf;base64,') ? 'raw' : 'image';
        const cloudRes = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
            { method: 'POST', body: formData }
        );

        const cloudJson = (await cloudRes.json().catch(() => ({}))) as {
            secure_url?: string;
            error?: { message?: string };
        };
        if (!cloudRes.ok || !cloudJson.secure_url) {
            return NextResponse.json(
                { error: cloudJson?.error?.message || 'Cloudinary upload failed.' },
                { status: 502 }
            );
        }

        return NextResponse.json({ secure_url: cloudJson.secure_url }, { status: 200 });
    } catch {
        return NextResponse.json({ error: 'Unexpected upload error.' }, { status: 500 });
    }
}
