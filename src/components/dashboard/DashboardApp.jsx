import React, { useState, useEffect } from 'react';
import { initSupabase } from '../../lib/supabase';
import Login from './Login';
import CMSManager from './CMSManager';
import { ErrorBoundary } from './ErrorBoundary';
import { DialogProvider } from './dialogs/DialogContext';

export default function DashboardApp() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let subscription;
        let active = true;

        const setupAuth = async () => {
            const supabase = await initSupabase();
            if (!supabase) {
                if (active) setLoading(false);
                return;
            }

            const { data: { session } } = await supabase.auth.getSession();
            if (active) {
                setUser(session?.user ?? null);
                setLoading(false);
            }

            const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
                if (active) {
                    setUser(nextSession?.user ?? null);
                    setLoading(false);
                }
            });
            subscription = data?.subscription;
        };

        setupAuth();

        return () => {
            active = false;
            if (subscription) subscription.unsubscribe();
        };
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-primary flex flex-col items-center justify-center gap-4">
                <div className="w-12 h-12 border-4 border-white/10 border-t-brand-light rounded-full animate-spin"></div>
                <span className="text-text-muted text-sm tracking-widest uppercase animate-pulse">Loading environment...</span>
            </div>
        );
    }

    // Pass the user context down if authenticated
    return (
        <ErrorBoundary>
            <DialogProvider>
                {user ? <CMSManager user={user} /> : <Login />}
            </DialogProvider>
        </ErrorBoundary>
    );
}
