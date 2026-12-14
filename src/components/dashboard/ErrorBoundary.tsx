'use client';

import React, { type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        if (process.env.NODE_ENV === 'development') {
            console.error("ErrorBoundary caught an error:", error, errorInfo);
        }
        this.setState({ error, errorInfo });
    }

    render() {
        if (this.state.hasError) {
            const isDev = process.env.NODE_ENV === 'development';
            return (
                <div className="min-h-screen bg-primary text-text-primary flex items-center justify-center p-6 font-sans">
                    <div className="glass-effect max-w-lg w-full rounded-2xl p-8 border border-white/10 text-center flex flex-col items-center gap-4">
                        <div className="rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center size-14">
                            <i className="fas fa-triangle-exclamation text-2xl" aria-hidden="true"></i>
                        </div>
                        <h2 className="text-xl font-bold text-white m-0">Something went wrong</h2>
                        <p className="text-sm text-text-muted m-0">
                            The dashboard encountered an unexpected error. Please reload to continue safely.
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-2 px-6 py-2.5 rounded-xl bg-linear-to-r from-brand-light to-brand-dark text-white text-sm font-medium cursor-pointer transition-all hover:brightness-110"
                        >
                            Reload Dashboard
                        </button>
                        {isDev && (
                            <details className="w-full text-left mt-4 p-3 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-red-300 whitespace-pre-wrap overflow-auto max-h-60">
                                <summary className="cursor-pointer">Developer Error Details</summary>
                                {this.state.error && this.state.error.toString()}
                                {'\n'}
                                {this.state.errorInfo && this.state.errorInfo.componentStack}
                            </details>
                        )}
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
