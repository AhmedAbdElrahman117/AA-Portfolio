'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { initSupabase } from '@/lib/supabase/client';
import { useDialog } from './dialogs/DialogContext';
import ThemeToggle from './ThemeToggle';
import AnalyticsManager from './managers/AnalyticsManager';
import ProjectsManager from './managers/ProjectsManager';
import HomeManager from './managers/HomeManager';
import AboutManager from './managers/AboutManager';
import SkillsManager from './managers/SkillsManager';
import ServicesManager from './managers/ServicesManager';
import CertificatesManager from './managers/CertificatesManager';
import ContactManager from './managers/ContactManager';

export default function CMSManager({ user }) {
    const [activeTab, setActiveTab] = useState('analytics');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarPinned, setIsSidebarPinned] = useState(false);

    useEffect(() => {
        try {
            if (localStorage.getItem('aa-sidebar-pinned') === 'true') {
                setIsSidebarPinned(true);
            }
        } catch {
            // Ignore storage restrictions
        }
    }, []);

    // Allow Escape key to smoothly close the mobile sidebar drawer
    useEffect(() => {
        if (!isSidebarOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsSidebarOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isSidebarOpen]);
    const { confirm } = useDialog();
    const router = useRouter();
    const portfolioUrl = '/';

    const toggleSidebarPinned = () => {
        setIsSidebarPinned((prev) => {
            const next = !prev;
            try {
                localStorage.setItem('aa-sidebar-pinned', String(next));
            } catch {
                // Ignore storage restrictions
            }
            return next;
        });
    };

    const handleLogout = async () => {
        const confirmed = await confirm({
            title: 'Logout?',
            description: 'Are you sure you want to end your session?',
            confirmLabel: 'Logout',
            cancelLabel: 'Stay Signed In',
            variant: 'danger',
            icon: 'fas fa-sign-out-alt',
        });

        if (confirmed) {
            const supabase = await initSupabase();
            try {
                if (supabase) await supabase.auth.signOut();
                router.replace('/dashboard/login');
                router.refresh();
            } catch (error) {
                console.error("Logout error", error);
            }
        }
    };

    const navItems = [
        { id: 'analytics', label: 'Analytics', icon: 'fa-chart-line' },
        { id: 'home', label: 'Home', icon: 'fa-home' },
        { id: 'about', label: 'About', icon: 'fa-user' },
        { id: 'skills', label: 'Skills', icon: 'fa-cogs' },
        { id: 'services', label: 'Services', icon: 'fa-concierge-bell' },
        { id: 'projects', label: 'Projects', icon: 'fa-folder-open' },
        { id: 'certificates', label: 'Certificates', icon: 'fa-certificate' },
        { id: 'contact', label: 'Contact Info', icon: 'fa-envelope' }
    ];

    return (
        <div className="dashboard-root h-dvh w-full bg-primary text-text-primary flex overflow-hidden font-sans relative">
            {/* Mobile Sidebar Overlay (smooth fade on open & close) */}
            <div
                aria-hidden="true"
                onClick={() => setIsSidebarOpen(false)}
                className={`fixed inset-0 bg-black/60 z-40 md:hidden will-change-[opacity] transition-opacity ${
                    isSidebarOpen
                        ? 'duration-280 ease-out opacity-100 pointer-events-auto'
                        : 'duration-220 ease-in opacity-0 pointer-events-none'
                }`}
            />

            {/* Full-Height Sidebar — Mobile slides smoothly via GPU translate3d; Desktop shrinks to 76px icon rail or pins open at 260px */}
            <aside
                style={{ contain: 'layout style' }}
                className={`dashboard-sidebar group/sidebar fixed inset-y-0 left-0 h-dvh w-65 bg-[#0a0a0a] border-r border-white/10 flex flex-col z-50 overflow-hidden md:will-change-[width] md:transition-[width,box-shadow] md:duration-250 md:ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isSidebarPinned
                        ? 'md:w-65'
                        : 'md:w-19 md:hover:w-65 md:hover:shadow-[12px_0_40px_rgba(0,0,0,0.35)]'
                } ${isSidebarOpen ? 'mobile-open pointer-events-auto' : 'pointer-events-none md:pointer-events-auto'}`}
            >
                <div className="h-navbar shrink-0 flex items-center justify-between px-4 border-b border-white/10 overflow-hidden">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 flex items-center justify-center gap-0.5 shrink-0 animate-scaleIn">
                            <span className="text-3xl font-bold bg-linear-to-br from-brand-light to-brand-dark bg-clip-text text-transparent leading-none">A</span>
                            <span className="text-3xl font-bold bg-linear-to-br from-brand-light to-brand-dark bg-clip-text text-transparent leading-none transform translate-y-1">A</span>
                        </div>
                        <span
                            className={`text-lg font-semibold text-white tracking-wide whitespace-nowrap transition-opacity duration-200 ${
                                isSidebarPinned ? 'md:opacity-100' : 'md:opacity-0 md:group-hover/sidebar:opacity-100'
                            }`}
                        >
                            Dashboard
                        </span>
                    </div>

                    {/* Desktop/Tablet Expand / Shrink Sidebar Toggle */}
                    <button
                        type="button"
                        onClick={toggleSidebarPinned}
                        aria-label={isSidebarPinned ? 'Shrink sidebar' : 'Expand sidebar'}
                        aria-pressed={isSidebarPinned}
                        title={isSidebarPinned ? 'Shrink sidebar (auto-expand on hover)' : 'Pin sidebar expanded'}
                        className={`sidebar-pin-btn hidden rounded-lg bg-white/5 border border-white/10 text-text-secondary items-center justify-center shrink-0 cursor-pointer transition-all duration-200 size-8 md:flex hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                            isSidebarPinned
                                ? 'opacity-100'
                                : 'opacity-0 pointer-events-none group-hover/sidebar:opacity-100 group-hover/sidebar:pointer-events-auto'
                        }`}
                    >
                        <i
                            className={`fas ${isSidebarPinned ? 'fa-angles-left' : 'fa-angles-right'} text-xs`}
                            aria-hidden="true"
                        />
                    </button>

                    {/* Mobile Close Button */}
                    <button
                        type="button"
                        className="dashboard-icon-btn md:hidden text-white/70 p-1.5 rounded-lg transition-colors hover:bg-white/10 hover:text-white"
                        onClick={() => setIsSidebarOpen(false)}
                        aria-label="Close navigation"
                    >
                        <i className="fas fa-times text-xl"></i>
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto overflow-x-hidden py-md px-2.5 dialog-scroll">
                    <ul className="flex flex-col gap-1">
                        {navItems.map(item => {
                            const isActive = activeTab === item.id;
                            return (
                                <li key={item.id}>
                                    <button
                                        onClick={() => {
                                            setActiveTab(item.id);
                                            if (window.innerWidth < 768) {
                                                setIsSidebarOpen(false);
                                            }
                                        }}
                                        title={item.label}
                                        className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-lg font-medium transition-colors duration-200 overflow-hidden whitespace-nowrap ${
                                            isActive
                                                ? 'nav-tab-active bg-linear-to-r from-brand-light/20 to-brand-dark/20 text-white border-l-4 border-brand-light'
                                                : 'text-text-muted border-l-4 border-transparent hover:bg-white/5 hover:text-white'
                                        }`}
                                    >
                                        <div className="w-6 shrink-0 flex justify-center">
                                            <i className={`fas ${item.icon} ${isActive ? 'text-brand-light drop-shadow-[0_0_8px_rgba(33,150,243,0.8)]' : ''}`}></i>
                                        </div>
                                        <span
                                            className={`transition-opacity duration-200 truncate ${
                                                isSidebarPinned ? 'md:opacity-100' : 'md:opacity-0 md:group-hover/sidebar:opacity-100'
                                            }`}
                                        >
                                            {item.label}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="p-3 border-t border-white/10 flex flex-col gap-2 shrink-0 overflow-hidden">
                    <a
                        href={portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View Portfolio"
                        className={`dashboard-ghost-btn w-full flex items-center justify-center px-3 py-2.5 rounded-lg border border-white/10 text-text-primary transition-all duration-200 font-medium text-sm whitespace-nowrap overflow-hidden hover:bg-white/5 hover:border-brand-light ${
                            isSidebarPinned ? 'gap-2' : 'gap-2 md:gap-0 md:group-hover/sidebar:gap-2'
                        }`}
                    >
                        <i className="fas fa-external-link-alt shrink-0" aria-hidden="true"></i>
                        <span
                            className={`overflow-hidden transition-all duration-200 ${
                                isSidebarPinned
                                    ? 'md:max-w-40 md:opacity-100'
                                    : 'md:max-w-0 md:opacity-0 md:group-hover/sidebar:max-w-40 md:group-hover/sidebar:opacity-100'
                            }`}
                        >
                            View Portfolio
                        </span>
                    </a>
                    <button
                        type="button"
                        onClick={handleLogout}
                        title="Logout"
                        className={`w-full flex items-center justify-center px-3 py-2.5 rounded-lg bg-red-500 text-white shadow-[0_4px_10px_rgba(244,67,54,0.3)] transition-all duration-200 font-medium text-sm whitespace-nowrap overflow-hidden cursor-pointer hover:bg-red-600 hover:shadow-[0_6px_15px_rgba(244,67,54,0.5)] ${
                            isSidebarPinned ? 'gap-2' : 'gap-2 md:gap-0 md:group-hover/sidebar:gap-2'
                        }`}
                    >
                        <i className="fas fa-sign-out-alt shrink-0" aria-hidden="true"></i>
                        <span
                            className={`overflow-hidden transition-all duration-200 ${
                                isSidebarPinned
                                    ? 'md:max-w-40 md:opacity-100'
                                    : 'md:max-w-0 md:opacity-0 md:group-hover/sidebar:max-w-40 md:group-hover/sidebar:opacity-100'
                            }`}
                        >
                            Logout
                        </span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main
                className={`flex-1 flex flex-col h-dvh relative bg-primary w-full max-w-full overflow-x-hidden transition-[padding] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isSidebarPinned ? 'md:pl-65' : 'md:pl-19'
                }`}
            >
                {/* Background ambient glow (zero-blur radial gradient for smooth 60fps dialogs & scrolling) */}
                <div
                    className="absolute -top-45 left-[16%] w-155 h-155 rounded-full pointer-events-none"
                    style={{ background: 'radial-gradient(circle, rgba(33,150,243,0.12) 0%, rgba(33,150,243,0.03) 45%, transparent 70%)' }}
                    aria-hidden="true"
                ></div>

                <header className="dashboard-header h-navbar bg-primary/80 backdrop-blur-xl border-b border-white/10 flex justify-between items-center px-4 sticky top-0 z-30 md:px-lg">
                    <div className="md:hidden flex items-center gap-3">
                        <button className="dashboard-icon-btn text-white text-xl p-2 rounded-lg transition-colors hover:bg-white/10" onClick={() => setIsSidebarOpen(true)} aria-label="Open navigation">
                            <i className="fas fa-bars"></i>
                        </button>
                        <span className="font-bold text-lg capitalize">{activeTab}</span>
                    </div>
                    <div className="hidden md:block">
                        <h2 key={activeTab} className="text-xl font-semibold m-0 text-white capitalize animate-tabSwitch">{activeTab} Management</h2>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4">
                        <ThemeToggle />
                        <span className="hidden text-sm text-text-muted sm:inline">Welcome, <span className="text-brand-light font-medium">{user.email.split('@')[0]}</span></span>
                        <div className="keep-white rounded-full bg-linear-to-br from-brand-light to-brand-dark flex items-center justify-center shadow-glow border border-white/20 shrink-0 size-8">
                            <i className="fas fa-user text-white text-xs"></i>
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 relative z-10 scroll-smooth w-full md:p-8 lg:p-10">
                    <div className="max-w-max-width mx-auto w-full">
                        <div className={activeTab === 'analytics' ? 'block animate-tabSwitch' : 'hidden'}><AnalyticsManager /></div>
                        <div className={activeTab === 'home' ? 'block animate-tabSwitch' : 'hidden'}><HomeManager /></div>
                        <div className={activeTab === 'about' ? 'block animate-tabSwitch' : 'hidden'}><AboutManager /></div>
                        <div className={activeTab === 'skills' ? 'block animate-tabSwitch' : 'hidden'}><SkillsManager /></div>
                        <div className={activeTab === 'services' ? 'block animate-tabSwitch' : 'hidden'}><ServicesManager /></div>
                        <div className={activeTab === 'projects' ? 'block animate-tabSwitch' : 'hidden'}><ProjectsManager /></div>
                        <div className={activeTab === 'certificates' ? 'block animate-tabSwitch' : 'hidden'}><CertificatesManager /></div>
                        <div className={activeTab === 'contact' ? 'block animate-tabSwitch' : 'hidden'}><ContactManager /></div>
                    </div>
                </div>
            </main>
        </div>
    );
}
