'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { getTheme, toggleTheme, applyTheme, THEME_STORAGE_KEY } from '@/lib/theme';

const NAV_ITEMS = [
    { id: 'home', label: 'Home', icon: 'fa-home' },
    { id: 'about', label: 'About', icon: 'fa-user' },
    { id: 'skills', label: 'Skills', icon: 'fa-code' },
    { id: 'services', label: 'Services', icon: 'fa-concierge-bell' },
    { id: 'portfolio', label: 'Portfolio', icon: 'fa-briefcase' },
    { id: 'contact', label: 'Contact', icon: 'fa-envelope' },
];

export default function Navbar() {
    const [activeSection, setActiveSection] = useState('home');
    const [scrolled, setScrolled] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [theme, setTheme] = useState<'dark' | 'light'>('dark');

    const isScrollingFromClickRef = useRef(false);
    const clickScrollTimeoutRef = useRef<number | null>(null);
    const debounceTimerRef = useRef<number | null>(null);
    const rafIdRef = useRef<number | null>(null);

    useEffect(() => {
        setTheme(getTheme() === 'light' ? 'light' : 'dark');

        const handleThemeEvent = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            setTheme(detail?.theme === 'light' ? 'light' : 'dark');
        };

        const handleStorage = (e: StorageEvent) => {
            if (e.key === THEME_STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
                setTheme(applyTheme(e.newValue) as 'dark' | 'light');
            }
        };

        window.addEventListener('themechange', handleThemeEvent);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('themechange', handleThemeEvent);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);

            if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = window.setTimeout(() => {
                if (rafIdRef.current || isScrollingFromClickRef.current) return;

                rafIdRef.current = requestAnimationFrame(() => {
                    const sections = document.querySelectorAll('section');
                    const scrollPosition = window.scrollY + 70 + window.innerHeight / 3;

                    let current: string | null = null;
                    sections.forEach((section) => {
                        if (current) return;
                        const el = section as HTMLElement;
                        if (scrollPosition >= el.offsetTop && scrollPosition < el.offsetTop + el.offsetHeight) {
                            current = el.getAttribute('id');
                        }
                    });

                    if (current) setActiveSection(current);
                    rafIdRef.current = null;
                });
            }, 80);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', handleScroll);
            if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
            if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
            if (clickScrollTimeoutRef.current) window.clearTimeout(clickScrollTimeoutRef.current);
        };
    }, []);

    useEffect(() => {
        if (!drawerOpen) return;
        const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
        const navbar = document.getElementById('navbar');
        const prevBodyOverflow = document.body.style.overflow;
        const prevBodyPaddingRight = document.body.style.paddingRight;
        const prevNavbarPaddingRight = navbar ? navbar.style.paddingRight : '';

        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
            if (navbar) {
                navbar.style.paddingRight = `${scrollbarWidth}px`;
            }
        }
        return () => {
            document.body.style.overflow = prevBodyOverflow;
            document.body.style.paddingRight = prevBodyPaddingRight;
            if (navbar) {
                navbar.style.paddingRight = prevNavbarPaddingRight;
            }
        };
    }, [drawerOpen]);

    const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
        e.preventDefault();
        setDrawerOpen(false);
        const section = document.getElementById(sectionId);
        if (!section) return;

        isScrollingFromClickRef.current = true;
        setActiveSection(sectionId);

        requestAnimationFrame(() => {
            window.scrollTo({
                top: section.offsetTop - 70,
                behavior: 'smooth',
            });
        });

        if (clickScrollTimeoutRef.current) window.clearTimeout(clickScrollTimeoutRef.current);
        clickScrollTimeoutRef.current = window.setTimeout(() => {
            isScrollingFromClickRef.current = false;
        }, 1000);
    };

    const handleThemeToggle = () => {
        const next = toggleTheme();
        setTheme(next === 'light' ? 'light' : 'dark');
    };

    const isLight = theme === 'light';

    return (
        <>
            <nav
                className={`fixed top-0 left-0 w-full h-navbar bg-primary/90 backdrop-blur-[10px] z-1000 border-b border-border transition-all duration-300 transform translate-y-0 ${
                    scrolled ? 'shadow-lg navbar-scrolled' : ''
                }`}
                id="navbar"
            >
                <div className="max-w-container mx-auto px-lg flex items-center justify-between size-full">
                    <a
                        href="#home"
                        onClick={(e) => handleNavClick(e, 'home')}
                        className="text-2xl font-bold flex items-center gap-xs"
                    >
                        <span className="gradient-text">A</span>
                        <span className="text-text-primary">A</span>
                    </a>

                    <div className="flex items-center gap-3 h-full">
                        <ul className="flex gap-md h-full items-center m-0 max-md:hidden list-none p-0">
                            {NAV_ITEMS.map((item) => (
                                <li key={item.id} className="h-full flex items-center">
                                    <a
                                        href={`#${item.id}`}
                                        onClick={(e) => handleNavClick(e, item.id)}
                                        className={`nav-link ${activeSection === item.id ? 'active' : ''}`}
                                        data-section={item.id}
                                    >
                                        {item.label}
                                    </a>
                                </li>
                            ))}
                        </ul>

                        <button
                            type="button"
                            id="portfolio-theme-toggle"
                            onClick={handleThemeToggle}
                            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
                            aria-pressed={isLight}
                            title="Toggle light / dark mode"
                            className="theme-toggle-btn inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white/6 border border-white/12 text-white text-xs font-medium transition-all duration-200 cursor-pointer shrink-0 hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
                        >
                            <span
                                className={`size-5 rounded-lg flex items-center justify-center transition-transform duration-300 ${
                                    isLight
                                        ? 'bg-amber-400/20 text-amber-500 rotate-0'
                                        : 'bg-brand-light/20 text-brand-light -rotate-12'
                                }`}
                                aria-hidden="true"
                            >
                                <i className={`fas ${isLight ? 'fa-moon' : 'fa-sun'} text-[11px]`} />
                            </span>
                            <span className="hidden sm:inline">{isLight ? 'Dark' : 'Light'}</span>
                        </button>

                        <button
                            type="button"
                            className="hidden flex-col gap-1.25 bg-none border-none cursor-pointer p-sm max-md:flex"
                            id="hamburger"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Toggle menu"
                            aria-expanded={drawerOpen}
                            aria-controls="drawer"
                        >
                            <span className="block w-6.25 h-0.75 bg-linear-to-r from-brand-light to-brand-dark rounded-sm transition-all duration-300" />
                            <span className="block w-6.25 h-0.75 bg-linear-to-r from-brand-light to-brand-dark rounded-sm transition-all duration-300" />
                            <span className="block w-6.25 h-0.75 bg-linear-to-r from-brand-light to-brand-dark rounded-sm transition-all duration-300" />
                        </button>
                    </div>
                </div>
            </nav>

            {/* Mobile Drawer */}
            <div
                className={`fixed top-0 left-0 w-75 h-dvh bg-primary/95 backdrop-blur-[15px] z-1001 transition-transform duration-300 shadow-[5px_0_25px_rgba(0,0,0,0.5)] border-r border-border max-w-full ${
                    drawerOpen ? 'translate-x-0' : '-translate-x-[110%]'
                }`}
                id="drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
            >
                <div className="h-full flex flex-col p-lg overflow-y-auto">
                    <div className="flex items-center justify-between mb-xl pb-md border-b border-border">
                        <span className="text-xl font-semibold gradient-text">Menu</span>
                        <button
                            type="button"
                            className="bg-none border-none text-text-primary text-xl cursor-pointer p-sm transition-colors duration-300 hover:text-brand-accent hover:rotate-90"
                            id="closeDrawer"
                            onClick={() => setDrawerOpen(false)}
                            aria-label="Close menu"
                        >
                            <i className="fas fa-times" />
                        </button>
                    </div>

                    <div className="flex flex-col gap-2">
                        {NAV_ITEMS.map((item) => (
                            <a
                                key={item.id}
                                href={`#${item.id}`}
                                onClick={(e) => handleNavClick(e, item.id)}
                                className={`flex items-center gap-3 py-4 px-4 rounded-lg text-text-primary text-base font-medium transition-all duration-300 hover:bg-white/5 hover:text-brand-light drawer-link ${
                                    activeSection === item.id ? 'active' : ''
                                }`}
                                data-section={item.id}
                            >
                                <i className={`fas ${item.icon} w-5 text-center text-brand-light`} /> {item.label}
                            </a>
                        ))}
                    </div>
                </div>
            </div>

            <div
                className={`fixed inset-0 bg-black/60 z-1000 transition-all duration-300 backdrop-blur-[3px] ${
                    drawerOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
                }`}
                id="drawerOverlay"
                onClick={() => setDrawerOpen(false)}
            />
        </>
    );
}
