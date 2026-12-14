'use client';

import { useEffect, useState, type CSSProperties } from 'react';

export default function SplashScreen() {
    const [fading, setFading] = useState(false);
    const [removed, setRemoved] = useState(false);

    useEffect(() => {
        document.documentElement.classList.add('overflow-hidden');

        // Data is already server-rendered via Next.js SSR/ISR — play crisp splash reveal then fade & unmount
        const fadeTimer = window.setTimeout(() => {
            setFading(true);
            document.documentElement.classList.remove('overflow-hidden');
        }, 700);

        const removeTimer = window.setTimeout(() => {
            setRemoved(true);
        }, 1200);

        return () => {
            window.clearTimeout(fadeTimer);
            window.clearTimeout(removeTimer);
            document.documentElement.classList.remove('overflow-hidden');
        };
    }, []);

    if (removed) return null;

    return (
        <div
            id="splash-screen"
            className="splash-screen"
            aria-hidden="true"
            style={{
                opacity: fading ? 0 : 1,
                pointerEvents: fading ? 'none' : 'auto',
            }}
        >
            <div className="splash-bg">
                <div className="splash-orb orb-1" />
                <div className="splash-orb orb-2" />
                <div className="splash-orb orb-3" />
                <div className="splash-grid" />

                <div className="splash-particles">
                    {Array.from({ length: 12 }, (_, idx) => (
                        <span key={idx} style={{ '--i': idx + 1 } as CSSProperties} />
                    ))}
                </div>

                <div className="splash-ring" />
                <div className="splash-ring ring-2" />
            </div>

            <div className="splash-content">
                <div className="splash-logo">
                    <span className="logo-letter">A</span>
                    <span className="logo-letter">A</span>
                </div>

                <div className="splash-icons">
                    <div className="splash-icon" style={{ '--delay': 0 } as CSSProperties}>
                        <img src="/assets/code-solid-full.svg" className="splash-svg-icon" alt="Code" />
                    </div>
                    <div className="icon-connector" />
                    <div className="splash-icon" style={{ '--delay': 1 } as CSSProperties}>
                        <img src="/assets/mobile-solid-full.svg" className="splash-svg-icon" alt="Mobile" />
                    </div>
                    <div className="icon-connector" />
                    <div className="splash-icon" style={{ '--delay': 2 } as CSSProperties}>
                        <img src="/assets/flutter-brands-solid-full.svg" className="splash-svg-icon" alt="Flutter" />
                    </div>
                    <div className="icon-connector" />
                    <div className="splash-icon" style={{ '--delay': 3 } as CSSProperties}>
                        <img src="/assets/github-brands-solid-full.svg" className="splash-svg-icon" alt="GitHub" />
                    </div>
                </div>

                <div className="splash-text">
                    <span className="welcome-text">Welcome To My</span>
                    <span className="portfolio-text gradient-text">Portfolio Website</span>
                </div>

                <div className="splash-loader">
                    <div className="splash-loader-bar" />
                </div>
                <span className="splash-loading-text" role="status" aria-live="polite">
                    Loading...
                </span>
            </div>
        </div>
    );
}
