// src/lib/utils.js

export function getBrowserName(userAgent) {
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Edg")) return "Edge";
    if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
    if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
    return "Unknown Browser";
}

export async function getVisitorGeoData() {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch('https://ipapi.co/json/', {
            signal: controller.signal,
            headers: { 'Accept': 'application/json' }
        });

        clearTimeout(timeoutId);

        if (!response.ok) throw new Error('Network response was not ok');

        const data = await response.json();
        return {
            ip: data.ip || 'Unknown',
            country: data.country_name || 'Unknown',
            city: data.city || 'Unknown',
            region: data.region || 'Unknown',
            isp: data.org || 'Unknown',
            org: data.org || 'Unknown',
            deviceType: /Mobile|Android|iP(ad|hone|od)/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
            browser: getBrowserName(navigator.userAgent),
            timestamp: new Date().toISOString()
        };
    } catch (error) {
        console.warn("Could not fetch precise geo data, falling back to basic metrics.");
        return {
            ip: 'Unknown',
            country: 'Unknown',
            city: 'Unknown',
            region: 'Unknown',
            isp: 'Unknown',
            org: 'Unknown',
            deviceType: /Mobile|Android|iP(ad|hone|od)/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
            browser: getBrowserName(navigator.userAgent),
            timestamp: new Date().toISOString()
        };
    }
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

const VISITOR_ID_KEY = 'aa_portfolio_visitor_id';

export async function recordVisitor() {
    try {
        const { initSupabase } = await import('./supabase');
        const supabase = await initSupabase();
        if (!supabase) return;

        // Prevent recording on localhost or dashboard
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            return;
        }

        if (window.location.pathname.includes('/dashboard')) {
            return;
        }

        const sessionKey = 'aa_portfolio_session_recorded';
        if (sessionStorage.getItem(sessionKey)) {
            return; // Already recorded this session
        }

        const geoData = await getVisitorGeoData();
        const visitorId = generateUuid();

        const { error } = await supabase.from('visitors').insert({
            id: visitorId,
            timestamp: geoData.timestamp,
            ip: geoData.ip,
            country: geoData.country,
            city: geoData.city,
            region: geoData.region,
            isp: geoData.isp,
            org: geoData.org,
            browser: geoData.browser,
            device_type: geoData.deviceType,
            user_agent: navigator.userAgent,
            referrer: document.referrer || 'Direct',
            duration: 0,
        });

        if (!error) {
            sessionStorage.setItem(sessionKey, 'true');
            sessionStorage.setItem(VISITOR_ID_KEY, visitorId);
        } else {
            console.error("Error recording visitor:", error);
        }
    } catch (error) {
        console.error("Error recording visitor:", error);
    }
}

let sessionStartTime = null;
let sessionActive = false;
let visibilityChanges = 0;
let lastInteractionTime = Date.now();
const IDLE_TIMEOUT = 5 * 60 * 1000; // 5 minutes

export function setupSessionDurationTracking() {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return;
    }
    if (window.location.pathname.includes('/dashboard')) {
        return;
    }

    sessionStartTime = Date.now();
    sessionActive = true;
    lastInteractionTime = sessionStartTime;
    const sessionId = 'session_' + Math.random().toString(36).slice(2, 11) + '_' + sessionStartTime;

    function resetIdleTimer() {
        lastInteractionTime = Date.now();
    }

    const interactionEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    interactionEvents.forEach((event) => {
        window.addEventListener(event, resetIdleTimer, { passive: true });
    });

    document.addEventListener('visibilitychange', () => {
        visibilityChanges++;
        resetIdleTimer();
    });

    async function sendDuration() {
        if (!sessionActive) return;

        const now = Date.now();
        let duration = now - sessionStartTime;

        if (now - lastInteractionTime > IDLE_TIMEOUT) {
            duration -= (now - lastInteractionTime - IDLE_TIMEOUT);
        }

        if (duration < 5000) return; // Ignore less than 5 seconds

        const durationSeconds = Math.floor(duration / 1000);
        const visitorId = sessionStorage.getItem(VISITOR_ID_KEY) || null;

        const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = await import('./supabase');
        const url = `${SUPABASE_URL}/rest/v1/session_updates`;

        const payload = {
            visitor_id: visitorId,
            session_id: sessionId,
            duration: durationSeconds,
            visibility_changes: visibilityChanges,
            device_type: /Mobile|Android|iP(ad|hone|od)/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
            source: 'public_portfolio',
            timestamp: new Date().toISOString(),
        };

        // Use fetch with keepalive: true so custom Supabase apikey headers are sent reliably on tab close
        fetch(url, {
            method: 'POST',
            keepalive: true,
            headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
                Prefer: 'return=minimal',
            },
            body: JSON.stringify(payload),
        }).catch(console.error);
    }

    // Send duration when user leaves
    window.addEventListener('beforeunload', sendDuration);

    // Also dispatch on pagehide (mobile)
    window.addEventListener('pagehide', sendDuration);
}
