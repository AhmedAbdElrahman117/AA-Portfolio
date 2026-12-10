import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import BaseDialog from './BaseDialog';

const DialogContext = createContext(null);

export function useDialog() {
    const ctx = useContext(DialogContext);
    if (!ctx) {
        throw new Error('useDialog must be used within a DialogProvider');
    }
    return ctx;
}

const ALERT_VARIANTS = {
    error: {
        icon: 'fas fa-circle-exclamation',
        tone: 'danger',
        buttonClass: 'bg-red-500 hover:bg-red-600 text-white shadow-[0_6px_20px_-4px_rgba(239,68,68,0.5)]',
    },
    warning: {
        icon: 'fas fa-triangle-exclamation',
        tone: 'warning',
        buttonClass: 'bg-amber-500 hover:bg-amber-600 text-black font-semibold shadow-[0_6px_20px_-4px_rgba(245,158,11,0.45)]',
    },
    success: {
        icon: 'fas fa-circle-check',
        tone: 'success',
        buttonClass: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_6px_20px_-4px_rgba(16,185,129,0.45)]',
    },
    info: {
        icon: 'fas fa-circle-info',
        tone: 'brand',
        buttonClass: 'bg-gradient-to-r from-brand-light to-brand-dark hover:brightness-110 text-white shadow-[0_6px_20px_-4px_rgba(33,150,243,0.45)]',
    },
};

const TOAST_VARIANTS = {
    success: {
        icon: 'fas fa-check',
        badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        border: 'border-emerald-500/25',
        bar: 'bg-emerald-400',
    },
    error: {
        icon: 'fas fa-exclamation',
        badge: 'bg-red-500/20 text-red-400 border-red-500/30',
        border: 'border-red-500/25',
        bar: 'bg-red-400',
    },
    warning: {
        icon: 'fas fa-triangle-exclamation',
        badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
        border: 'border-amber-500/25',
        bar: 'bg-amber-400',
    },
    info: {
        icon: 'fas fa-info',
        badge: 'bg-brand-light/20 text-brand-light border-brand-light/30',
        border: 'border-brand-light/25',
        bar: 'bg-brand-light',
    },
};

export function DialogProvider({ children }) {
    const [confirmState, setConfirmState] = useState(null);
    const [alertState, setAlertState] = useState(null);
    const [loadingState, setLoadingState] = useState(null);
    const [toasts, setToasts] = useState([]);

    const confirmResolverRef = useRef(null);
    const alertResolverRef = useRef(null);

    const confirm = useCallback((options = {}) => {
        return new Promise((resolve) => {
            confirmResolverRef.current = resolve;
            setConfirmState({
                open: true,
                title: options.title || 'Are you sure?',
                description: options.description || '',
                confirmLabel: options.confirmLabel || 'Confirm',
                cancelLabel: options.cancelLabel || 'Cancel',
                variant: options.variant || 'danger',
                icon: options.icon || (options.variant === 'danger' ? 'fas fa-trash-alt' : 'fas fa-question'),
            });
        });
    }, []);

    const closeConfirm = useCallback((confirmed) => {
        setConfirmState((prev) => (prev ? { ...prev, open: false } : null));
        if (confirmResolverRef.current) {
            confirmResolverRef.current(confirmed);
            confirmResolverRef.current = null;
        }
    }, []);

    const alert = useCallback((options = {}) => {
        return new Promise((resolve) => {
            alertResolverRef.current = resolve;
            setAlertState({
                open: true,
                title: options.title || 'Notice',
                description: options.description || '',
                footer: options.footer || '',
                variant: options.variant || 'info',
                confirmLabel: options.confirmLabel || 'Got it',
            });
        });
    }, []);

    const closeAlert = useCallback(() => {
        setAlertState((prev) => (prev ? { ...prev, open: false } : null));
        if (alertResolverRef.current) {
            alertResolverRef.current();
            alertResolverRef.current = null;
        }
    }, []);

    const showLoading = useCallback((options = {}) => {
        setLoadingState({
            open: true,
            title: options.title || 'Processing...',
            description: options.description || 'Please wait while we finish this step.',
        });
    }, []);

    const updateLoading = useCallback((options = {}) => {
        setLoadingState((prev) =>
            prev
                ? {
                      ...prev,
                      title: options.title ?? prev.title,
                      description: options.description ?? prev.description,
                  }
                : null
        );
    }, []);

    const hideLoading = useCallback(() => {
        setLoadingState((prev) => (prev ? { ...prev, open: false } : null));
    }, []);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 220);
    }, []);

    const notify = useCallback(
        ({ title, description = '', variant = 'success', duration = 2600 }) => {
            const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            setToasts((prev) => [...prev.slice(-3), { id, title, description, variant, duration, exiting: false }]);
            if (duration > 0) {
                setTimeout(() => dismissToast(id), duration);
            }
            return id;
        },
        [dismissToast]
    );

    const activeAlertVariant = alertState
        ? ALERT_VARIANTS[alertState.variant] || ALERT_VARIANTS.info
        : ALERT_VARIANTS.info;

    const isConfirmDanger = confirmState?.variant === 'danger';

    return (
        <DialogContext.Provider
            value={{
                confirm,
                alert,
                notify,
                showLoading,
                updateLoading,
                hideLoading,
            }}
        >
            {children}

            {/* Confirmation Dialog */}
            <BaseDialog
                open={Boolean(confirmState?.open)}
                onClose={() => closeConfirm(false)}
                title={confirmState?.title}
                subtitle={confirmState?.description}
                icon={confirmState?.icon}
                iconTone={isConfirmDanger ? 'danger' : 'brand'}
                size="sm"
                role="alertdialog"
                footer={
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={() => closeConfirm(false)}
                            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
                        >
                            {confirmState?.cancelLabel}
                        </button>
                        <button
                            type="button"
                            onClick={() => closeConfirm(true)}
                            className={`w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1015] ${
                                isConfirmDanger
                                    ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_6px_20px_-4px_rgba(239,68,68,0.5)] focus-visible:ring-red-400'
                                    : 'bg-gradient-to-r from-brand-light to-brand-dark hover:brightness-110 text-white shadow-[0_6px_20px_-4px_rgba(33,150,243,0.45)] focus-visible:ring-brand-light'
                            }`}
                        >
                            {confirmState?.confirmLabel}
                        </button>
                    </div>
                }
            >
                {!confirmState?.description && (
                    <p className="text-sm text-text-secondary leading-relaxed">
                        Please confirm you want to proceed with this action.
                    </p>
                )}
            </BaseDialog>

            {/* Alert Dialog */}
            <BaseDialog
                open={Boolean(alertState?.open)}
                onClose={closeAlert}
                title={alertState?.title}
                icon={activeAlertVariant.icon}
                iconTone={activeAlertVariant.tone}
                size="sm"
                role="alertdialog"
                footer={
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={closeAlert}
                            className={`w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-6 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${activeAlertVariant.buttonClass}`}
                        >
                            {alertState?.confirmLabel}
                        </button>
                    </div>
                }
            >
                <div className="flex flex-col gap-3">
                    {alertState?.description && (
                        <p className="text-sm text-white/85 leading-relaxed break-words">
                            {alertState.description}
                        </p>
                    )}
                    {alertState?.footer && (
                        <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-text-secondary break-all">
                            {alertState.footer}
                        </div>
                    )}
                </div>
            </BaseDialog>

            {/* Blocking Upload / Progress Dialog */}
            <BaseDialog
                open={Boolean(loadingState?.open)}
                dismissible={false}
                busy={true}
                size="sm"
                role="alertdialog"
            >
                <div className="flex flex-col items-center text-center py-4 gap-4">
                    <div className="relative w-14 h-14 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border-[3px] border-white/10" />
                        <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-brand-light border-r-brand-dark animate-spin" />
                        <i className="fas fa-cloud-arrow-up text-brand-light text-lg" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                        <h3 className="text-base font-semibold text-white">
                            {loadingState?.title}
                        </h3>
                        <p className="text-sm text-text-secondary leading-relaxed">
                            {loadingState?.description}
                        </p>
                    </div>
                </div>
            </BaseDialog>

            {/* Toast Notification Stack */}
            {typeof document !== 'undefined' &&
                toasts.length > 0 &&
                createPortal(
                    <div
                        aria-live="polite"
                        aria-atomic="true"
                        className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:top-5 z-[120] flex flex-col gap-2.5 sm:w-[360px] pointer-events-none"
                    >
                        {toasts.map((toast) => {
                            const style = TOAST_VARIANTS[toast.variant] || TOAST_VARIANTS.info;
                            return (
                                <div
                                    key={toast.id}
                                    role="status"
                                    className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-[#11131a]/95 backdrop-blur-xl border ${style.border} shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)] px-4 py-3.5 flex items-start gap-3 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                                        toast.exiting
                                            ? 'opacity-0 -translate-y-2 sm:translate-y-0 sm:translate-x-4 scale-95'
                                            : 'opacity-100 translate-y-0 sm:translate-x-0 scale-100 animate-toastIn'
                                    }`}
                                >
                                    <div
                                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.badge}`}
                                    >
                                        <i className={`${style.icon} text-xs`} aria-hidden="true" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-white leading-snug">
                                            {toast.title}
                                        </p>
                                        {toast.description && (
                                            <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                                                {toast.description}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => dismissToast(toast.id)}
                                        aria-label="Dismiss notification"
                                        className="w-7 h-7 rounded-lg text-text-muted hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors shrink-0"
                                    >
                                        <i className="fas fa-times text-xs" aria-hidden="true" />
                                    </button>
                                    {toast.duration > 0 && (
                                        <div
                                            className={`absolute bottom-0 left-0 h-[2px] ${style.bar} opacity-75 animate-toastProgress`}
                                            style={{ animationDuration: `${toast.duration}ms` }}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>,
                    document.body
                )}
        </DialogContext.Provider>
    );
}
