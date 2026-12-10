// src/lib/imageOptimizer.js
// Unified Cloudinary on-the-fly conversion & sizing helper for both Portfolio and Dashboard.
// Automatically applies f_auto (WebP/AVIF), q_auto, dpr_auto, and exact target dimensions.

/**
 * Optimizes an image URL for display at a specific target size.
 * - Cloudinary URLs: injects `f_auto,q_auto,dpr_auto,w_<width>[,h_<height>],c_<crop>`
 *   right after `/upload/`, preserving any version/folder path and avoiding double transforms.
 * - Relative local asset paths: normalizes leading slash.
 * - Blob/data URLs: returned untouched.
 *
 * @param {string} url
 * @param {{ width?: number | null, height?: number | null, crop?: string, quality?: string, gravity?: string | null }} [options]
 * @returns {string}
 */
export function optimizeImageUrl(
    url,
    { width = 600, height = null, crop = 'limit', quality = 'auto', gravity = null } = {}
) {
    if (!url || typeof url !== 'string') return '';
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        return url.startsWith('/') ? url : `/${url}`;
    }

    if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
        return url;
    }

    const parts = [
        'f_auto',
        `q_${quality}`,
        'dpr_auto',
        `c_${crop}`,
        width ? `w_${Math.round(width)}` : null,
        height ? `h_${Math.round(height)}` : null,
        gravity && (crop === 'fill' || crop === 'thumb') ? `g_${gravity}` : null,
    ].filter(Boolean);

    const transform = parts.join(',');

    // Strip any existing transformation segment immediately after /upload/ (e.g. f_auto,q_auto,w_400/)
    // while keeping version segments (v1234567890/) intact.
    const [prefix, rest] = url.split('/upload/');
    const cleanedRest = rest.replace(/^(?:[a-z]{1,3}_[^/]+,)*[a-z]{1,3}_[^/]+\//i, (segment) =>
        /^v\d+\/$/.test(segment) ? segment : ''
    );

    return `${prefix}/upload/${transform}/${cleanedRest}`;
}

/**
 * Generates a responsive `srcset` string for Cloudinary URLs.
 * Returns empty string for non-Cloudinary URLs so browsers fall back to `src`.
 *
 * @param {string} url
 * @param {number[]} [widths]
 * @param {{ height?: number | null, crop?: string, quality?: string, gravity?: string | null }} [options]
 * @returns {string}
 */
export function buildCloudinarySrcSet(url, widths = [320, 640, 960], options = {}) {
    if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
        return '';
    }
    return widths
        .map((w) => `${optimizeImageUrl(url, { ...options, width: w })} ${w}w`)
        .join(', ');
}
