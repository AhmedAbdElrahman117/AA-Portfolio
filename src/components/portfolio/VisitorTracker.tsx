'use client';

import { useEffect } from 'react';

const SESSION_RECORDED_KEY = 'aa_portfolio_session_recorded';
const VISITOR_ID_KEY = 'aa_portfolio_visitor_id';
const IDLE_TIMEOUT = 5 * 60 * 1000;
const MIN_DURATION_SECONDS = 5;

function getDeviceType(ua: string): 'Desktop' | 'Mobile' | 'Tablet' {
    if (/iPad|Tablet/i.test(ua)) return 'Tablet';
    if (/Mobile|Android|iPhone|iPod/i.test(ua)) return 'Mobile';
    return 'Desktop';
}

function generateUuid(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

function shouldSkipTracking(): boolean {
    if (typeof window === 'undefined') return true;
    if (window.location.pathname.startsWith('/dashboard')) return true;

    const isLocal =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const forceTrack = new URLSearchParams(window.location.search).get('track') === '1';
    return isLocal && !forceTrack;
}

export default function VisitorTracker() {
    useEffect(() => {
        if (shouldSkipTracking()) return;

        let activeVisitorId: string | null = null;
        try {
            if (sessionStorage.getItem(SESSION_RECORDED_KEY)) {
                activeVisitorId = sessionStorage.getItem(VISITOR_ID_KEY);
            }
        } catch {
            // Ignore private browsing restrictions
        }

        if (!activeVisitorId) {
            const newId = generateUuid();
            fetch('/api/track', {
                method: 'POST',
                keepalive: true,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: newId,
                    referrer: document.referrer || 'Direct',
                }),
            })
                .then((res) => {
                    if (res.ok) {
                        activeVisitorId = newId;
                        try {
                            sessionStorage.setItem(SESSION_RECORDED_KEY, 'true');
                            sessionStorage.setItem(VISITOR_ID_KEY, newId);
                        } catch {
                            // Ignore storage restrictions
                        }
                    }
                })
                .catch(() => {});
        }

        const sessionStartTime = Date.now();
        let lastInteractionTime = sessionStartTime;
        let totalIdleMs = 0;
        let visibilityChanges = 0;
        let lastSentDuration = 0;
        const sessionId = `session_${Math.random().toString(36).slice(2, 11)}_${sessionStartTime}`;

        const resetIdleTimer = () => {
            const now = Date.now();
            if (now - lastInteractionTime > IDLE_TIMEOUT) {
                totalIdleMs += now - lastInteractionTime - IDLE_TIMEOUT;
            }
            lastInteractionTime = now;
        };

        const sendDuration = (force = false) => {
            let visitorId = activeVisitorId;
            if (!visitorId) {
                try {
                    visitorId = sessionStorage.getItem(VISITOR_ID_KEY);
                } catch {
                    visitorId = null;
                }
            }
            if (!visitorId) return;

            const now = Date.now();
            let activeMs = now - sessionStartTime - totalIdleMs;
            if (now - lastInteractionTime > IDLE_TIMEOUT) {
                activeMs -= now - lastInteractionTime - IDLE_TIMEOUT;
            }

            const durationSeconds = Math.max(0, Math.floor(activeMs / 1000));
            if (durationSeconds < MIN_DURATION_SECONDS) return;
            if (!force && durationSeconds - lastSentDuration < 5) return;
            if (durationSeconds <= lastSentDuration) return;

            lastSentDuration = durationSeconds;

            fetch('/api/track/session', {
                method: 'POST',
                keepalive: true,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    visitor_id: visitorId,
                    session_id: sessionId,
                    duration: durationSeconds,
                    visibility_changes: visibilityChanges,
                    device_type: getDeviceType(navigator.userAgent || ''),
                }),
            }).catch(() => {});
        };

        const interactionEvents: Array<keyof WindowEventMap> = ['mousedown', 'keydown', 'scroll', 'touchstart'];
        interactionEvents.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));

        const heartbeat = window.setInterval(() => {
            if (document.visibilityState === 'visible') sendDuration(false);
        }, 30000);

        const onVisibilityChange = () => {
            visibilityChanges += 1;
            if (document.visibilityState === 'hidden') sendDuration(true);
            else resetIdleTimer();
        };
        const onPageHide = () => {
            window.clearInterval(heartbeat);
            sendDuration(true);
        };
        const onBeforeUnload = () => {
            sendDuration(true);
        };

        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('pagehide', onPageHide);
        window.addEventListener('beforeunload', onBeforeUnload);

        return () => {
            window.clearInterval(heartbeat);
            interactionEvents.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('pagehide', onPageHide);
            window.removeEventListener('beforeunload', onBeforeUnload);
        };
    }, []);

    return null;
}
