// src/lib/utils.js
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase';
import { maskIpAddress, clampText } from './security';

export function getBrowserName(userAgent) {
    if (/Edg\//i.test(userAgent)) return 'Edge';
    if (/OPR\/|Opera/i.test(userAgent)) return 'Opera';
    if (/Firefox\//i.test(userAgent)) return 'Firefox';
    if (/Chrome\//i.test(userAgent) && !/Edg\//i.test(userAgent)) return 'Chrome';
    if (/Safari\//i.test(userAgent) && !/Chrome\//i.test(userAgent)) return 'Safari';
    if (/MSIE|Trident\//i.test(userAgent)) return 'IE';
    return 'Unknown';
}

function getDeviceType(userAgent) {
    if (/iPad|Tablet/i.test(userAgent)) return 'Tablet';
    if (/Mobile|Android|iPhone|iPod/i.test(userAgent)) return 'Mobile';
    return 'Desktop';
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        clearTimeout(timeoutId);
    }
}

export async function getVisitorGeoData() {
    const ua = navigator.userAgent || '';
    const base = {
        deviceType: getDeviceType(ua),
        browser: getBrowserName(ua),
        timestamp: new Date().toISOString(),
    };

    // Provider 1: ipwho.is (generous rate limit, CORS-friendly, provides ISP + Org)
    try {
        const data = await fetchJsonWithTimeout('https://ipwho.is/', 4500);
        if (data && data.success !== false && data.ip) {
            return {
                ...base,
                ip: maskIpAddress(data.ip),
                country: clampText(data.country, 100),
                city: clampText(data.city, 100),
                region: clampText(data.region, 100),
                isp: clampText(data.connection?.isp || data.connection?.org, 160),
                org: clampText(data.connection?.org || data.connection?.isp, 160),
            };
        }
    } catch {
        // Fall through to secondary provider
    }

    // Provider 2: ipapi.co fallback
    try {
        const data = await fetchJsonWithTimeout('https://ipapi.co/json/', 4500);
        if (data && !data.error && data.ip) {
            return {
                ...base,
                ip: maskIpAddress(data.ip),
                country: clampText(data.country_name, 100),
                city: clampText(data.city, 100),
                region: clampText(data.region, 100),
                isp: clampText(data.org, 160),
                org: clampText(data.org, 160),
            };
        }
    } catch {
        // Fall through to basic fallback
    }

    return {
        ...base,
        ip: 'Unknown',
        country: 'Unknown',
        city: 'Unknown',
        region: 'Unknown',
        isp: 'Unknown',
        org: 'Unknown',
    };
}

function generateUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

function shouldSkipTracking() {
    if (typeof window === 'undefined') return true;
    if (window.location.pathname.includes('/dashboard')) return true;

    const isLocal =
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';

    // Allow explicit `?track=1` override for testing analytics locally
    const forceTrack = new URLSearchParams(window.location.search).get('track') === '1';
    return isLocal && !forceTrack;
}

const SESSION_RECORDED_KEY = 'aa_portfolio_session_recorded';
const VISITOR_ID_KEY = 'aa_portfolio_visitor_id';

let activeVisitorId = null;
let trackingInitialized = false;

function safeSessionGet(key) {
    try {
        return sessionStorage.getItem(key);
    } catch {
        return null;
    }
}

function safeSessionSet(key, value) {
    try {
        sessionStorage.setItem(key, value);
    } catch {
        // Ignore private browsing storage restrictions
    }
}

export async function recordVisitor() {
    try {
        if (shouldSkipTracking()) return null;

        const existingId = safeSessionGet(VISITOR_ID_KEY);
        if (safeSessionGet(SESSION_RECORDED_KEY) && existingId) {
            activeVisitorId = existingId;
            return existingId;
        }

        const geoData = await getVisitorGeoData();
        const visitorId = generateUuid();

        const response = await fetch(`${SUPABASE_URL}/rest/v1/visitors`, {
            method: 'POST',
            keepalive: true,
            headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
                Prefer: 'return=minimal',
            },
            body: JSON.stringify({
                id: visitorId,
                timestamp: geoData.timestamp,
                ip: maskIpAddress(geoData.ip),
                country: clampText(geoData.country, 100),
                city: clampText(geoData.city, 100),
                region: clampText(geoData.region, 100),
                isp: clampText(geoData.isp, 160),
                org: clampText(geoData.org, 160),
                browser: clampText(geoData.browser, 40),
                device_type: geoData.deviceType,
                user_agent: clampText(navigator.userAgent || '', 512, ''),
                referrer: clampText(document.referrer || 'Direct', 512, 'Direct'),
                duration: 0,
            }),
        });

        if (response.ok) {
            activeVisitorId = visitorId;
            safeSessionSet(SESSION_RECORDED_KEY, 'true');
            safeSessionSet(VISITOR_ID_KEY, visitorId);
            return visitorId;
        } else {
            return null;
        }
    } catch {
        return null;
    }
}

const IDLE_TIMEOUT = 5 * 60 * 1000; // 5 minutes
const MIN_DURATION_SECONDS = 5;

export function setupSessionDurationTracking() {
    if (trackingInitialized || shouldSkipTracking()) return;
    trackingInitialized = true;

    const sessionStartTime = Date.now();
    let lastInteractionTime = sessionStartTime;
    let totalIdleMs = 0;
    let visibilityChanges = 0;
    let lastSentDuration = 0;

    const sessionId =
        'session_' + Math.random().toString(36).slice(2, 11) + '_' + sessionStartTime;

    function resetIdleTimer() {
        const now = Date.now();
        if (now - lastInteractionTime > IDLE_TIMEOUT) {
            totalIdleMs += now - lastInteractionTime - IDLE_TIMEOUT;
        }
        lastInteractionTime = now;
    }

    const interactionEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    interactionEvents.forEach((event) => {
        window.addEventListener(event, resetIdleTimer, { passive: true });
    });

    // 100% synchronous so `fetch(..., { keepalive: true })` fires reliably during pagehide/beforeunload
    function sendDuration(force = false) {
        const visitorId = activeVisitorId || safeSessionGet(VISITOR_ID_KEY);
        if (!visitorId) return; // Wait until visitor row exists in DB to satisfy FK constraint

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

        const payload = {
            visitor_id: visitorId,
            session_id: sessionId,
            duration: durationSeconds,
            visibility_changes: visibilityChanges,
            device_type: getDeviceType(navigator.userAgent || ''),
            source: 'public_portfolio',
            timestamp: new Date().toISOString(),
        };

        fetch(`${SUPABASE_URL}/rest/v1/session_updates`, {
            method: 'POST',
            keepalive: true,
            headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
                Prefer: 'return=minimal',
            },
            body: JSON.stringify(payload),
        }).catch(() => {});
    }

    // Periodic heartbeat every 30s while tab is visible (drives live Realtime updates in dashboard)
    const heartbeatInterval = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
            sendDuration(false);
        }
    }, 30000);

    document.addEventListener('visibilitychange', () => {
        visibilityChanges++;
        if (document.visibilityState === 'hidden') {
            sendDuration(true);
        } else {
            resetIdleTimer();
        }
    });

    // Reliable mobile + desktop unload triggers
    window.addEventListener('pagehide', () => {
        window.clearInterval(heartbeatInterval);
        sendDuration(true);
    });
    window.addEventListener('beforeunload', () => {
        sendDuration(true);
    });
}
