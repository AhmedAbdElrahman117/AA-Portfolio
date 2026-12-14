// src/lib/security.js
// Centralized DOM, URL, CSS, and privacy sanitization helpers.

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const ICON_CLASS_RE = /^[a-zA-Z0-9\s-]+$/;
const SCHEME_LESS_DOMAIN_RE = /^(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+(?:\/.*)?$/;

/**
 * Escapes HTML special characters for safe insertion into HTML strings/attributes.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
    if (value == null) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Validates and normalizes URLs against an explicit protocol allowlist.
 * Blocks javascript:, data:, vbscript:, file:, and protocol-relative (//) URLs.
 *
 * @param {unknown} raw
 * @param {{ allowMailtoTel?: boolean, allowRelative?: boolean, autoHttps?: boolean }} [options]
 * @returns {string} Safe URL or '' if invalid/disallowed
 */
export function sanitizeSafeUrl(
    raw,
    { allowMailtoTel = false, allowRelative = true, autoHttps = false } = {}
) {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '#') return '';

    // Reject protocol-relative URLs (//evil.com) and control chars
    if (/^\/\//.test(trimmed) || /[\u0000-\u001F\u007F]/.test(trimmed)) {
        return '';
    }

    // Auto-prepend https:// for scheme-less external domains (e.g. "github.com/user")
    let candidate = trimmed;
    if (autoHttps && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate) && !candidate.startsWith('/')) {
        if (SCHEME_LESS_DOMAIN_RE.test(candidate)) {
            candidate = `https://${candidate}`;
        }
    }

    // Relative asset paths (e.g. "assets/CV.pdf" or "/AA-Portfolio/assets/CV.pdf")
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
        if (!allowRelative) return '';
        if (candidate.startsWith('..') || candidate.includes('\\')) return '';
        return candidate;
    }

    try {
        const parsed = new URL(candidate);
        const allowedProtocols = allowMailtoTel
            ? ['https:', 'http:', 'mailto:', 'tel:']
            : ['https:', 'http:'];
        if (!allowedProtocols.includes(parsed.protocol)) {
            return '';
        }
        return parsed.href;
    } catch {
        return '';
    }
}

/**
 * Validates a hex color string to prevent CSS property/style injection.
 * @param {unknown} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function sanitizeHexColor(value, fallback = '#2196F3') {
    if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
        return value.trim();
    }
    return fallback;
}

/**
 * Validates Font Awesome icon class names.
 * @param {unknown} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function sanitizeIconClass(value, fallback = 'fas fa-star') {
    if (typeof value === 'string') {
        const cleaned = value.trim();
        if (cleaned.length > 0 && cleaned.length <= 64 && ICON_CLASS_RE.test(cleaned)) {
            return cleaned;
        }
    }
    return fallback;
}

/**
 * Strips any legacy HTML tags (e.g., <strong class="...">) cleanly into plain text.
 * @param {unknown} value
 * @returns {string}
 */
export function stripHtmlTags(value) {
    if (typeof value !== 'string') return '';
    return value.replace(/<[^>]*>/g, '');
}

/**
 * Masks visitor IP addresses for privacy before storing in analytics.
 * IPv4: 197.55.12.xxx | IPv6: first 3 hextets + ::xxxx
 * @param {unknown} rawIp
 * @returns {string}
 */
export function maskIpAddress(rawIp) {
    if (typeof rawIp !== 'string') return 'Unknown';
    const cleaned = rawIp.trim();
    if (!cleaned || cleaned === 'Unknown') return 'Unknown';

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned)) {
        const parts = cleaned.split('.');
        return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
    }

    if (cleaned.includes(':')) {
        const parts = cleaned.split(':');
        return `${parts[0] || ''}:${parts[1] || ''}:${parts[2] || ''}::xxxx`;
    }

    return cleaned.slice(0, 45);
}

/**
 * Clamps and trims a string field safely for analytics/API payloads.
 * @param {unknown} value
 * @param {number} maxLen
 * @param {string} [fallback]
 * @returns {string}
 */
export function clampText(value, maxLen, fallback = 'Unknown') {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    return trimmed.slice(0, maxLen);
}
