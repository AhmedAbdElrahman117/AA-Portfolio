'use client';

import { useState, useEffect } from 'react';
import { getTheme, toggleTheme, applyTheme, THEME_STORAGE_KEY } from '../../lib/theme';

export default function ThemeToggle({ className = '' }) {
    // Match SSR ('dark') on initial render, then sync with active client theme post-hydration
    const [theme, setTheme] = useState<'dark' | 'light'>('dark');

    useEffect(() => {
        setTheme(getTheme() === 'light' ? 'light' : 'dark');
        const handleThemeEvent = (e) => {
            if (e.detail?.theme) setTheme(e.detail.theme);
            else setTheme(getTheme() === 'light' ? 'light' : 'dark');
        };
        const handleStorage = (e) => {
            if (e.key === THEME_STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
                applyTheme(e.newValue);
            }
        };

        window.addEventListener('themechange', handleThemeEvent);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('themechange', handleThemeEvent);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const isLight = theme === 'light';

    return (
        <button
            type="button"
            onClick={() => setTheme(toggleTheme())}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-pressed={isLight}
            title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            className={`theme-toggle-btn relative inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white/6 border border-white/12 text-white text-xs font-medium transition-all duration-200 cursor-pointer shrink-0 hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${className}`}
        >
            <span
                className={`rounded-lg flex items-center justify-center transition-transform duration-300 size-5 ${
                    isLight ? 'bg-amber-400/20 text-amber-500 rotate-0' : 'bg-brand-light/20 text-brand-light -rotate-12'
                }`}
                aria-hidden="true"
            >
                <i className={`fas ${isLight ? 'fa-moon' : 'fa-sun'} text-[11px]`} />
            </span>
            <span className="hidden sm:inline">{isLight ? 'Dark' : 'Light'}</span>
        </button>
    );
}
