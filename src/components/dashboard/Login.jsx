import React, { useState } from 'react';
import { initSupabase } from '../../lib/supabase';
import { useDialog } from './dialogs/DialogContext';
import ThemeToggle from './ThemeToggle';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { alert, notify } = useDialog();

    const handleLogin = async (e) => {
        e.preventDefault();

        if (!email || !password) {
            await alert({
                variant: 'error',
                title: 'Validation Error',
                description: 'Please enter both email and password.',
            });
            return;
        }

        // Domain validation from original code
        if (!email.endsWith('@aa.com')) {
            await alert({
                variant: 'error',
                title: 'Access Denied',
                description: 'Only authorized administrators can access the dashboard.',
            });
            return;
        }

        setLoading(true);
        const supabase = await initSupabase();

        try {
            if (!supabase) throw new Error('Supabase client is not initialized.');
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;

            notify({
                variant: 'success',
                title: 'Login Successful',
                description: 'Welcome back to the dashboard!',
                duration: 2000,
            });
            // State will be handled by the parent App component (onAuthStateChange)
        } catch (error) {
            console.error("Login mapping error", error);
            let message = error.message || 'Invalid email or password.';

            await alert({
                variant: 'error',
                title: 'Login Failed',
                description: message,
                footer: `Error code: ${error.code || error.status || 'Unknown'}`,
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
                    className="absolute w-[520px] h-[520px] rounded-full top-[-140px] right-[-140px]"
                    style={{ background: 'radial-gradient(circle, rgba(33,150,243,0.22) 0%, rgba(33,150,243,0.05) 45%, transparent 70%)' }}
                ></div>
                <div
                    className="absolute w-[420px] h-[420px] rounded-full bottom-[-100px] left-[-100px]"
                    style={{ background: 'radial-gradient(circle, rgba(103,58,183,0.22) 0%, rgba(103,58,183,0.05) 45%, transparent 70%)' }}
                ></div>
            </div>

            <div className="glass-effect w-full max-w-[420px] p-2xl rounded-2xl relative z-10 shadow-2xl border-t border-white/10">
                <div className="text-center mb-xl">
                    <div className="w-[80px] h-[80px] mx-auto bg-gradient-to-br from-brand-light to-brand-dark rounded-full flex items-center justify-center relative mb-md shadow-glow">
                        <span className="text-3xl font-bold text-white tracking-wider">AA</span>
                        <div className="absolute w-full h-full border border-brand-light/50 rounded-full animate-ping"></div>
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
                            className="w-full bg-black/40 border border-border text-text-primary rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-brand-light transition-colors"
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
                            className="w-full bg-black/40 border border-border text-text-primary rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-brand-light transition-colors"
                            placeholder="Password"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-brand-light to-brand-dark text-white font-medium py-3 rounded-xl shadow-md hover:shadow-glow hover:-translate-y-[2px] transition-all duration-300 disabled:opacity-70 disabled:pointer-events-none mt-2 flex justify-center items-center gap-2"
                    >
                        {loading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-sign-in-alt"></i>}
                        {loading ? 'Authenticating...' : 'Login'}
                    </button>
                </form>

                <div className="mt-xl text-center">
                    <a href="/" className="text-sm text-text-muted hover:text-brand-light transition-colors flex items-center justify-center gap-2">
                        <i className="fas fa-arrow-left"></i> Back to Portfolio
                    </a>
                </div>
            </div>
        </div>
    );
}
