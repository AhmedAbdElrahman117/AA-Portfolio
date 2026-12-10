import React, { useEffect, useRef, useState, useId } from 'react';
import { createPortal } from 'react-dom';

const SIZE_CLASSES = {
    sm: 'sm:max-w-[420px]',
    md: 'sm:max-w-[540px]',
    lg: 'sm:max-w-[680px]',
    xl: 'sm:max-w-[780px]',
};

function getFocusableElements(container) {
    if (!container) return [];
    const selector = [
        'a[href]',
        'button:not([disabled])',
        'textarea:not([disabled])',
        'input:not([disabled]):not([type="hidden"])',
        'select:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
    ].join(', ');
    return Array.from(container.querySelectorAll(selector)).filter(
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
}) {
    const [mounted, setMounted] = useState(open);
    const [visible, setVisible] = useState(false);
    const dialogRef = useRef(null);
    const previousFocusRef = useRef(null);
    const titleId = useId();
    const descId = useId();

    const canDismiss = dismissible && !busy;

    // Handle mount / enter / exit animation lifecycle
    useEffect(() => {
        if (open) {
            previousFocusRef.current = document.activeElement;
            setMounted(true);
            const raf1 = requestAnimationFrame(() => {
                const raf2 = requestAnimationFrame(() => {
                    setVisible(true);
                });
                return () => cancelAnimationFrame(raf2);
            });
            return () => cancelAnimationFrame(raf1);
        } else {
            setVisible(false);
            const timer = setTimeout(() => {
                setMounted(false);
                if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
                    previousFocusRef.current.focus();
                }
            }, 220);
            return () => clearTimeout(timer);
        }
    }, [open]);

    // Focus management & keyboard navigation (Escape + Tab trap)
    useEffect(() => {
        if (!mounted || !open) return;

        // Focus first interactive element inside dialog on open
        const focusTimer = setTimeout(() => {
            if (!dialogRef.current) return;
            const focusables = getFocusableElements(dialogRef.current);
            const preferred = focusables.find(
                (el) => el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'
            );
            if (preferred) {
                preferred.focus();
            } else if (focusables.length > 0) {
                focusables[0].focus();
            } else {
                dialogRef.current.focus();
            }
        }, 60);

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
            className={`fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6 md:p-8 transition-opacity duration-200 ease-out ${
                visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden={!open}
        >
            {/* Backdrop (locked: clicking outside does not close the dialog) */}
            <div
                className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity duration-200"
                aria-hidden="true"
            />

            {/* Dialog Surface: Bottom Sheet on mobile (<640px), Centered Modal on tablet/desktop */}
            <div
                ref={dialogRef}
                role={role}
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                aria-describedby={subtitle ? descId : undefined}
                tabIndex={-1}
                className={`relative z-10 w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.md} flex flex-col max-h-[92dvh] sm:max-h-[88dvh] bg-[#0e1015]/95 backdrop-blur-2xl border border-white/12 rounded-t-[26px] sm:rounded-2xl shadow-[0_24px_80px_-12px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden outline-none transform transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    visible
                        ? 'translate-y-0 sm:scale-100 opacity-100'
                        : 'translate-y-full sm:translate-y-4 sm:scale-[0.96] opacity-0'
                }`}
            >
                {/* Top Accent Hairline */}
                <div
                    className={`h-[2px] w-full bg-gradient-to-r ${
                        topAccentStyles[iconTone] || topAccentStyles.brand
                    } opacity-90 shrink-0`}
                />

                {/* Mobile Drag Handle Indicator */}
                <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                    <div className="w-10 h-1 rounded-full bg-white/20" />
                </div>

                {/* Header */}
                {(title || canDismiss) && (
                    <div className={`flex ${subtitle ? 'items-start' : 'items-center'} justify-between gap-4 px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-white/[0.08] shrink-0`}>
                        <div className={`flex ${subtitle ? 'items-start' : 'items-center'} gap-3.5 min-w-0`}>
                            {icon && (
                                <div
                                    className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${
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
                                        className="text-lg sm:text-[19px] font-semibold text-white tracking-tight leading-snug"
                                    >
                                        {title}
                                    </h2>
                                )}
                                {subtitle && (
                                    <p
                                        id={descId}
                                        className="text-xs sm:text-[13px] text-text-secondary mt-1 leading-relaxed"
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
                                className="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-red-500 border border-white/[0.08] hover:border-red-500 text-text-secondary hover:text-white flex items-center justify-center transition-all duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                            >
                                <i className="fas fa-times text-sm" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                )}

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 dialog-scroll">
                    {children}
                </div>

                {/* Sticky Footer */}
                {footer && (
                    <div className="px-5 sm:px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-4 border-t border-white/[0.08] bg-black/30 shrink-0">
                        {footer}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}
