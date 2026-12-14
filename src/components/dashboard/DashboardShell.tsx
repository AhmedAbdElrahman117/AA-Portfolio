'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import CMSManager from './CMSManager';
import { ErrorBoundary } from './ErrorBoundary';
import { DialogProvider } from './dialogs/DialogContext';

export default function DashboardShell({ initialUser }) {
    const [user, setUser] = useState(initialUser);
    const router = useRouter();

    useEffect(() => {
        const supabase = getSupabaseBrowserClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!session?.user) {
                setUser(null);
                router.replace('/dashboard/login');
                router.refresh();
            } else {
                setUser({ id: session.user.id, email: session.user.email || '' });
            }
        });

        return () => subscription?.unsubscribe();
    }, [router]);

    // Security: auto-logout admin session after 30 minutes of inactivity
    useEffect(() => {
        if (!user) return;
        const IDLE_LIMIT_MS = 30 * 60 * 1000;
        let idleTimer = null;

        const resetIdleTimer = () => {
            if (idleTimer) window.clearTimeout(idleTimer);
            idleTimer = window.setTimeout(async () => {
                const supabase = getSupabaseBrowserClient();
                await supabase.auth.signOut();
                router.replace('/dashboard/login');
                router.refresh();
            }, IDLE_LIMIT_MS);
        };

        const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
        events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
        resetIdleTimer();

        return () => {
            if (idleTimer) window.clearTimeout(idleTimer);
            events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
        };
    }, [user, router]);

    if (!user) {
        return (
            <div className="min-h-screen bg-primary flex flex-col items-center justify-center gap-4">
                <div className="border-4 border-white/10 border-t-brand-light rounded-full animate-spin size-2xl"></div>
                <span className="text-text-muted text-sm tracking-widest uppercase animate-pulse">Redirecting...</span>
            </div>
        );
    }

    return (
        <ErrorBoundary>
            <DialogProvider>
                <CMSManager user={user} />
            </DialogProvider>
        </ErrorBoundary>
    );
}
