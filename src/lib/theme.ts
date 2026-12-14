// src/lib/theme.js
export const THEME_STORAGE_KEY = 'aa-theme';

export function detectBrowserTheme() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return 'dark';
}

export function getTheme() {
    if (typeof document !== 'undefined') {
        const attr = document.documentElement.dataset.theme;
        if (attr === 'light' || attr === 'dark') return attr;
    }
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') return stored;
    } catch {
        // Ignore storage restrictions
    }
    const detected = detectBrowserTheme();
    try {
        localStorage.setItem(THEME_STORAGE_KEY, detected);
    } catch {
        // Ignore storage restrictions
    }
    return detected;
}

export function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = resolved;
        document.documentElement.style.colorScheme = resolved;
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
            metaTheme.setAttribute('content', resolved === 'light' ? '#f8fafc' : '#000000');
        }
    }
    try {
        localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch {
        // Ignore storage restrictions
    }
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: resolved } }));
    }
    return resolved;
}

export function toggleTheme() {
    return applyTheme(getTheme() === 'light' ? 'dark' : 'light');
}
