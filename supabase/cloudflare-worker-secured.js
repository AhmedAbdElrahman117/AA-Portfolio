/**
 * Hardened Cloudflare Worker for Cloudinary Upload & Delete
 * Deploy to: cloudinary-uploader.ahmedaboelnaga713.workers.dev
 *
 * Required Cloudflare Worker Secrets / Variables (Settings -> Variables and Secrets):
 *   - CLOUDINARY_CLOUD_NAME:    db2hsfkzd (optional, defaults to 'db2hsfkzd')
 *   - CLOUDINARY_API_KEY:       <your Cloudinary API key>
 *   - CLOUDINARY_API_SECRET:    <your Cloudinary API secret>
 * Optional overrides (safe public defaults built-in):
 *   - SUPABASE_URL:             https://jjsrjotgxhuzzhwjrspc.supabase.co
 *   - SUPABASE_PUBLISHABLE_KEY: sb_publishable_...
 */

const DEFAULT_SUPABASE_URL = 'https://jjsrjotgxhuzzhwjrspc.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';
const DEFAULT_CLOUD_NAME = 'db2hsfkzd';

const ALLOWED_FOLDERS = new Set(['portfolio']);
const ALLOWED_MIME_PREFIXES = [
    'data:image/jpeg;base64,',
    'data:image/png;base64,',
    'data:image/webp;base64,',
    'data:image/gif;base64,',
    'data:application/pdf;base64,',
];

const MAX_BODY_BYTES = 14 * 1024 * 1024; // ~10 MB raw file in base64
const PUBLIC_ID_REGEX = /^portfolio\/[a-zA-Z0-9_-]{4,120}$/;

function isAllowedOrigin(origin) {
    if (!origin) return false;
    if (origin === 'https://ahmedabdelrahman117.github.io') return true;
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/.test(origin);
}

function buildCorsHeaders(origin) {
    const allowedOrigin = isAllowedOrigin(origin) ? origin : 'https://ahmedabdelrahman117.github.io';
    return {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin',
    };
}

function jsonResponse(body, status, corsHeaders) {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'X-Content-Type-Options': 'nosniff',
            ...corsHeaders,
        },
    });
}

async function verifySupabaseAdmin(request, env) {
    const authHeader = request.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
        return { ok: false, status: 401, error: 'Missing bearer token' };
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return { ok: false, status: 401, error: 'Empty bearer token' };
    }

    const supabaseUrl = (env?.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
    const supabaseKey = env?.SUPABASE_PUBLISHABLE_KEY || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

    const verifyRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: 'GET',
        headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${token}`,
        },
    });

    if (!verifyRes.ok) {
        return { ok: false, status: 401, error: 'Invalid or expired session. Please log out and sign in again.' };
    }

    const user = await verifyRes.json();
    const isAdminRole = user?.app_metadata?.role === 'admin';
    if (!isAdminRole) {
        return {
            ok: false,
            status: 403,
            error: 'Forbidden: admin role not found in app_metadata. Run supabase/security_hardening.sql and sign in again.',
        };
    }

    return { ok: true, user };
}

async function sha1Hex(input) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

function extractSafePublicId(cloudinaryUrl, cloudName) {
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

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin') || '';
        const corsHeaders = buildCorsHeaders(origin);

        try {
            if (request.method === 'OPTIONS') {
                if (!isAllowedOrigin(origin)) {
                    return new Response('Forbidden origin', { status: 403 });
                }
                return new Response(null, { status: 204, headers: corsHeaders });
            }

            if (origin && !isAllowedOrigin(origin)) {
                return jsonResponse({ error: 'Origin not allowed' }, 403, corsHeaders);
            }

            if (request.method !== 'POST') {
                return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
            }

            const contentLength = Number(request.headers.get('Content-Length') || 0);
            if (contentLength > MAX_BODY_BYTES) {
                return jsonResponse({ error: 'Payload too large' }, 413, corsHeaders);
            }

            // Authenticate every mutating call against Supabase Auth
            const auth = await verifySupabaseAdmin(request, env);
            if (!auth.ok) {
                return jsonResponse({ error: auth.error }, auth.status, corsHeaders);
            }

            const cloudName = env?.CLOUDINARY_CLOUD_NAME || env?.CLOUD_NAME || DEFAULT_CLOUD_NAME;
            const apiKey = env?.CLOUDINARY_API_KEY || env?.API_KEY;
            const apiSecret = env?.CLOUDINARY_API_SECRET || env?.API_SECRET;
            if (!apiKey || !apiSecret) {
                return jsonResponse(
                    { error: 'Worker missing CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET environment variables.' },
                    500,
                    corsHeaders
                );
            }

            const url = new URL(request.url);
            let body;
            try {
                body = await request.json();
            } catch {
                return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
            }

            if (url.pathname === '/upload') {
                const { file, folder = 'portfolio' } = body || {};
                if (typeof file !== 'string' || !ALLOWED_MIME_PREFIXES.some((p) => file.startsWith(p))) {
                    return jsonResponse({ error: 'Unsupported or unsafe file type' }, 400, corsHeaders);
                }
                if (!ALLOWED_FOLDERS.has(folder)) {
                    return jsonResponse({ error: 'Invalid target folder' }, 400, corsHeaders);
                }

                const timestamp = Math.floor(Date.now() / 1000);
                const sigPayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
                const signature = await sha1Hex(sigPayload);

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

                const cloudJson = await cloudRes.json();
                if (!cloudRes.ok || !cloudJson.secure_url) {
                    return jsonResponse(
                        { error: cloudJson?.error?.message || 'Cloudinary upload failed' },
                        502,
                        corsHeaders
                    );
                }

                return jsonResponse({ secure_url: cloudJson.secure_url }, 200, corsHeaders);
            }

            if (url.pathname === '/delete') {
                const { link } = body || {};
                const publicId = extractSafePublicId(link, cloudName);
                if (!publicId) {
                    return jsonResponse({ error: 'Invalid Cloudinary asset URL' }, 400, corsHeaders);
                }

                const timestamp = Math.floor(Date.now() / 1000);
                const sigPayload = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
                const signature = await sha1Hex(sigPayload);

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
                    return jsonResponse({ error: 'Cloudinary delete failed' }, 502, corsHeaders);
                }

                return jsonResponse({ deleted: true }, 200, corsHeaders);
            }

            return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
        } catch (err) {
            return jsonResponse(
                { error: err?.message || 'Unexpected worker error' },
                500,
                corsHeaders
            );
        }
    },
};
