'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { initSupabase } from '@/lib/supabase/client';
import { useDialog } from './dialogs/DialogContext';
import ThemeToggle from './ThemeToggle';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const failedAttemptsRef = useRef(0);
    const lockedUntilRef = useRef(0);
    const { alert, notify } = useDialog();
    const router = useRouter();
    const portfolioUrl =
        process.env.NEXT_PUBLIC_PORTFOLIO_URL || 'https://ahmedabdelrahman117.github.io/AA-Portfolio/';

    const handleLogin = async (e) => {
        e.preventDefault();

        const now = Date.now();
        if (now < lockedUntilRef.current) {
            const waitSecs = Math.ceil((lockedUntilRef.current - now) / 1000);
            await alert({
                variant: 'warning',
                title: 'Too Many Attempts',
                description: `Please wait ${waitSecs} seconds before trying again.`,
            });
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail || !password) {
            await alert({
                variant: 'error',
                title: 'Validation Error',
                description: 'Please enter both email and password.',
            });
            return;
        }

        // Domain validation from original code
        if (!normalizedEmail.endsWith('@aa.com')) {
            await alert({
                variant: 'error',
                title: 'Login Failed',
                description: 'Invalid email or password, or unauthorized account.',
            });
            return;
        }

        setLoading(true);
        const supabase = await initSupabase();

        try {
            if (!supabase) throw new Error('Authentication service unavailable.');
            const { error } = await supabase.auth.signInWithPassword({
                email: normalizedEmail,
                password,
            });
            if (error) throw error;

            failedAttemptsRef.current = 0;
            lockedUntilRef.current = 0;

            notify({
                variant: 'success',
                title: 'Login Successful',
                description: 'Welcome back to the dashboard!',
                duration: 2000,
            });
            router.replace('/');
            router.refresh();
        } catch {
            failedAttemptsRef.current += 1;
            if (failedAttemptsRef.current >= 3) {
                const backoffMs = Math.min(30000, 5000 * Math.pow(2, failedAttemptsRef.current - 3));
                lockedUntilRef.current = Date.now() + backoffMs;
            }

            await alert({
                variant: 'error',
                title: 'Login Failed',
                description: 'Invalid email or password, or unauthorized account.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-login min-h-screen bg-primary flex items-center justify-center p-md relative overflow-hidden">
            {/* Theme toggle in top-right corner */}
            <div className="fixed top-4 right-4 z-20">
                <ThemeToggle />
            </div>
            {/* Ambient background glow (zero-blur radial gradients for low GPU overhead) */}
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                <div
                    className="absolute w-130 h-130 rounded-full -top-35 -right-35"
                    style={{ background: 'radial-gradient(circle, rgba(33,150,243,0.22) 0%, rgba(33,150,243,0.05) 45%, transparent 70%)' }}
                ></div>
                <div
                    className="absolute w-105 h-105 rounded-full -bottom-section -left-section"
                    style={{ background: 'radial-gradient(circle, rgba(103,58,183,0.22) 0%, rgba(103,58,183,0.05) 45%, transparent 70%)' }}
                ></div>
            </div>

            <div className="glass-effect w-full max-w-105 p-2xl rounded-2xl relative z-10 shadow-2xl border-t border-white/10">
                <div className="text-center mb-xl">
                    <div className="mx-auto bg-linear-to-br from-brand-light to-brand-dark rounded-full flex items-center justify-center relative mb-md shadow-glow size-20">
                        <span className="text-3xl font-bold text-white tracking-wider">AA</span>
                        <div className="absolute border border-brand-light/50 rounded-full animate-ping size-full"></div>
                    </div>
                    <h2 className="text-2xl font-bold text-text-primary mb-xs font-sans">Admin Portal</h2>
                    <p className="text-sm text-text-muted">Enter your credentials to continue</p>
                </div>

                <form onSubmit={handleLogin} className="flex flex-col gap-lg">
                    <div className="relative group">
                        <i className="fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-brand-light"></i>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-black/40 border border-border text-text-primary rounded-xl py-3 pl-12 pr-4 transition-colors focus:outline-none focus:border-brand-light"
                            placeholder="Admin Email"
                            required
                        />
                    </div>

                    <div className="relative group">
                        <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-brand-light"></i>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-black/40 border border-border text-text-primary rounded-xl py-3 pl-12 pr-4 transition-colors focus:outline-none focus:border-brand-light"
                            placeholder="Password"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-linear-to-r from-brand-light to-brand-dark text-white font-medium py-3 rounded-xl shadow-md transition-all duration-300 mt-2 flex justify-center items-center gap-2 hover:shadow-glow hover:-translate-y-0.5 disabled:opacity-70 disabled:pointer-events-none"
                    >
                        {loading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-sign-in-alt"></i>}
                        {loading ? 'Authenticating...' : 'Login'}
                    </button>
                </form>

                <div className="mt-xl text-center">
                    <a href={portfolioUrl} className="text-sm text-text-muted transition-colors flex items-center justify-center gap-2 hover:text-brand-light">
                        <i className="fas fa-arrow-left"></i> Back to Portfolio
                    </a>
                </div>
            </div>
        </div>
    );
}
