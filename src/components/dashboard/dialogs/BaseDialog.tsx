'use client';

import { useEffect, useRef, useState, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface BaseDialogProps {
    open: boolean;
    onClose?: () => void;
    title?: string;
    subtitle?: string;
    icon?: string;
    iconTone?: 'brand' | 'danger' | 'warning' | 'success' | string;
    size?: 'sm' | 'md' | 'lg' | 'xl' | string;
    role?: string;
    dismissible?: boolean;
    busy?: boolean;
    footer?: ReactNode;
    children?: ReactNode;
}

const SIZE_CLASSES: Record<string, string> = {
    sm: 'sm:max-w-105',
    md: 'sm:max-w-135',
    lg: 'sm:max-w-170',
    xl: 'sm:max-w-195',
};

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
    if (!container) return [];
    const selector = [
        'a[href]',
        'button:not([disabled])',
        'textarea:not([disabled])',
        'input:not([disabled]):not([type="hidden"])',
        'select:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
    ].join(', ');
    return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
    );
}

export default function BaseDialog({
    open,
    onClose,
    title,
    subtitle,
    icon,
    iconTone = 'brand',
    size = 'md',
    role = 'dialog',
    dismissible = true,
    busy = false,
    footer,
    children,
}: BaseDialogProps) {
    const [mounted, setMounted] = useState(open);
    const [entered, setEntered] = useState(false);
    const dialogRef = useRef<HTMLDivElement | null>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);
    const titleId = useId();
    const descId = useId();

    const canDismiss = dismissible && !busy;
    const visible = open && entered;

    // Handle mount / enter / exit animation lifecycle (single-render close start, GPU-only exit)
    useEffect(() => {
        let raf1 = 0;
        let raf2 = 0;
        let closeTimer = 0;

        if (open) {
            previousFocusRef.current = document.activeElement as HTMLElement | null;
            setMounted(true);
            raf1 = requestAnimationFrame(() => {
                raf2 = requestAnimationFrame(() => {
                    setEntered(true);
                });
            });
        } else if (mounted) {
            closeTimer = window.setTimeout(() => {
                setEntered(false);
                setMounted(false);
                if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
                    previousFocusRef.current.focus({ preventScroll: true });
                }
            }, 240);
        }

        return () => {
            if (raf1) cancelAnimationFrame(raf1);
            if (raf2) cancelAnimationFrame(raf2);
            if (closeTimer) clearTimeout(closeTimer);
        };
    }, [open, mounted]);

    // Focus management & keyboard navigation (Escape + Tab trap)
    useEffect(() => {
        if (!mounted || !open) return;

        // Wait until enter animation settles so focusing never causes mid-frame scroll/layout jank
        const focusTimer = window.setTimeout(() => {
            if (!dialogRef.current) return;
            const focusables = getFocusableElements(dialogRef.current);
            const preferred = focusables.find(
                (el) => el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'
            );
            if (preferred) {
                preferred.focus({ preventScroll: true });
            } else if (focusables.length > 0) {
                focusables[0].focus({ preventScroll: true });
            } else {
                dialogRef.current.focus({ preventScroll: true });
            }
        }, 210);

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (canDismiss && onClose) {
                    e.preventDefault();
                    onClose();
                }
                return;
            }

            if (e.key === 'Tab' && dialogRef.current) {
                const focusables = getFocusableElements(dialogRef.current);
                if (focusables.length === 0) {
                    e.preventDefault();
                    return;
                }
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey) {
                    if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
                        e.preventDefault();
                        last.focus();
                    }
                } else {
                    if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [mounted, open, canDismiss, onClose]);

    if (!mounted || typeof document === 'undefined') return null;

    const toneStyles = {
        brand: 'from-brand-light/20 to-brand-dark/25 text-brand-light border-brand-light/30',
        danger: 'from-red-500/20 to-rose-600/20 text-red-400 border-red-500/30',
        warning: 'from-amber-500/20 to-orange-500/20 text-amber-400 border-amber-500/30',
        success: 'from-emerald-500/20 to-teal-500/20 text-emerald-400 border-emerald-500/30',
    };

    const topAccentStyles = {
        brand: 'from-brand-light via-brand-dark to-brand-accent',
        danger: 'from-red-500 via-rose-500 to-orange-500',
        warning: 'from-amber-400 via-orange-500 to-amber-500',
        success: 'from-emerald-400 via-teal-500 to-cyan-500',
    };

    return createPortal(
        <div
            className={`fixed inset-0 z-100 flex items-end justify-center sm:items-center sm:p-6 md:p-8 ${
                visible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            aria-hidden={!open}
        >
            {/* Independent GPU-composited Backdrop Layer (avoids double-opacity RenderSurface jank) */}
            <div
                className={`fixed inset-0 bg-black/75 will-change-[opacity] transition-opacity ${
                    visible
                        ? 'duration-250 ease-out opacity-100'
                        : 'duration-200 ease-out opacity-0'
                }`}
                aria-hidden="true"
            />

            {/* Independent GPU-composited Dialog Surface */}
            <div
                ref={dialogRef}
                role={role}
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                aria-describedby={subtitle ? descId : undefined}
                tabIndex={-1}
                style={{ contain: 'layout style paint', backfaceVisibility: 'hidden' }}
                className={`app-dialog-surface relative z-10 w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.md} flex flex-col max-h-[92dvh] bg-[#0e1015] border border-white/12 rounded-t-[26px] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden outline-none transform-gpu will-change-[transform,opacity] transition-[transform,opacity] sm:max-h-[88dvh] sm:rounded-2xl ${
                    visible
                        ? 'duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] translate-y-0 opacity-100 sm:scale-100'
                        : 'duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] translate-y-10 opacity-0 sm:translate-y-3 sm:scale-[0.96] pointer-events-none'
                }`}
            >
                {/* Top Accent Hairline */}
                <div
                    className={`h-0.5 w-full bg-linear-to-r ${
                        topAccentStyles[iconTone] || topAccentStyles.brand
                    } opacity-90 shrink-0`}
                />

                {/* Mobile Drag Handle Indicator */}
                <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                    <div className="w-10 h-1 rounded-full bg-white/20" />
                </div>

                {/* Header */}
                {(title || canDismiss) && (
                    <div className={`flex ${subtitle ? 'items-start' : 'items-center'} justify-between gap-4 px-5 pt-3 pb-4 border-b border-white/8 shrink-0 sm:px-6 sm:pt-5`}>
                        <div className={`flex ${subtitle ? 'items-start' : 'items-center'} gap-3.5 min-w-0`}>
                            {icon && (
                                <div
                                    className={`rounded-xl bg-linear-to-br border flex items-center justify-center shrink-0 size-10 ${
                                        subtitle ? 'mt-0.5' : ''
                                    } ${
                                        toneStyles[iconTone] || toneStyles.brand
                                    }`}
                                >
                                    <i className={`${icon} text-base`} aria-hidden="true" />
                                </div>
                            )}
                            <div className="min-w-0">
                                {title && (
                                    <h2
                                        id={titleId}
                                        className="font-semibold text-white tracking-tight text-lg/snug sm:text-[19px]"
                                    >
                                        {title}
                                    </h2>
                                )}
                                {subtitle && (
                                    <p
                                        id={descId}
                                        className="text-text-secondary mt-1 text-xs/relaxed sm:text-[13px]"
                                    >
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                        </div>

                        {canDismiss && (
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close dialog"
                                className="rounded-xl bg-white/4 border border-white/8 text-text-secondary flex items-center justify-center transition-all duration-150 shrink-0 size-9 hover:bg-red-500 hover:border-red-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                            >
                                <i className="fas fa-times text-sm" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                )}

                {/* Scrollable Body */}
                <div className="dialog-scroll flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                    {children}
                </div>

                {/* Sticky Footer */}
                {footer && (
                    <div className="app-dialog-footer px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/8 bg-black/30 shrink-0 sm:px-6 sm:py-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}
