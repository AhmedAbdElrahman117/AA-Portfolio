'use client';

import { useEffect, useRef, useState } from 'react';
import { sanitizeSafeUrl } from '@/lib/security';
import type { CvSettings } from '@/types/portfolio';

interface HomeSectionProps {
    typewriterTexts: string[];
    cv: CvSettings;
}

export default function HomeSection({ typewriterTexts, cv }: HomeSectionProps) {
    const words =
        typewriterTexts && typewriterTexts.length > 0
            ? typewriterTexts
            : ['Ahmed Abdelrahman', 'Flutter Developer', 'Mobile Engineer'];

    const [introVisible, setIntroVisible] = useState(false);
    const [typedText, setTypedText] = useState('');
    const sectionRef = useRef<HTMLElement | null>(null);
    const lottieContainerRef = useRef<HTMLDivElement | null>(null);

    // Synced intro reveal + typewriter loop
    useEffect(() => {
        let active = true;
        let wordIndex = 0;
        let charIndex = 0;
        let deleting = false;
        let timer = 0;

        const introTimer = window.setTimeout(() => {
            if (!active) return;
            setIntroVisible(true);

            const tick = () => {
                if (!active) return;
                const currentWord = words[wordIndex] || 'Developer';

                if (!deleting) {
                    charIndex += 1;
                    setTypedText(currentWord.slice(0, charIndex));
                    if (charIndex < currentWord.length) {
                        timer = window.setTimeout(tick, 100);
                    } else {
                        deleting = true;
                        timer = window.setTimeout(tick, 2000);
                    }
                } else {
                    charIndex -= 1;
                    setTypedText(currentWord.slice(0, Math.max(0, charIndex)));
                    if (charIndex > 0) {
                        timer = window.setTimeout(tick, 50);
                    } else {
                        deleting = false;
                        wordIndex = (wordIndex + 1) % words.length;
                        timer = window.setTimeout(tick, 500);
                    }
                }
            };

            tick();
        }, 550);

        return () => {
            active = false;
            window.clearTimeout(introTimer);
            window.clearTimeout(timer);
        };
    }, [words.join('|')]);

    // Lazy-load lightweight lottie_light and auto-pause when #home is off-screen
    useEffect(() => {
        const container = lottieContainerRef.current;
        if (!container) return;

        let cancelled = false;
        let anim: { play: () => void; pause: () => void; destroy: () => void } | null = null;
        let observer: IntersectionObserver | null = null;

        (async () => {
            try {
                const [{ default: lottie }, res] = await Promise.all([
                    import('lottie-web/build/player/lottie_light'),
                    fetch('/assets/ProgrammingComputer.json'),
                ]);
                if (cancelled || !res.ok) return;
                const animationData = await res.json();
                if (cancelled) return;

                anim = lottie.loadAnimation({
                    container,
                    renderer: 'svg',
                    loop: true,
                    autoplay: true,
                    animationData,
                    rendererSettings: {
                        progressiveLoad: true,
                        hideOnTransparent: true,
                    },
                });

                const homeEl = sectionRef.current;
                if (homeEl && typeof IntersectionObserver !== 'undefined') {
                    observer = new IntersectionObserver(
                        (entries) => {
                            entries.forEach((entry) => {
                                if (entry.isIntersecting) anim?.play();
                                else anim?.pause();
                            });
                        },
                        { threshold: 0.05 }
                    );
                    observer.observe(homeEl);
                }
            } catch {
                // Non-critical animation
            }
        })();

        return () => {
            cancelled = true;
            observer?.disconnect();
            anim?.destroy();
        };
    }, []);

    const handleDownloadCv = () => {
        if (!cv?.path) {
            window.alert('CV file not available at the moment.');
            return;
        }
        const rawCvPath = cv.path.startsWith('http')
            ? cv.path
            : `/${cv.path.replace(/^\/+/, '')}`;
        const safeHref = sanitizeSafeUrl(rawCvPath);
        if (!safeHref) {
            window.alert('CV file link is invalid.');
            return;
        }
        const link = document.createElement('a');
        link.href = safeHref;
        link.download = cv.filename || 'Ahmed_Abdelrahman_CV.pdf';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <section
            ref={sectionRef}
            id="home"
            className="content-auto min-h-screen pt-22.5 pb-15 flex items-center justify-center relative overflow-hidden transition-opacity duration-1200 md:pt-30 md:pb-section"
        >
            <div className="max-w-container w-full mx-auto px-lg">
                <div className="grid grid-cols-1 gap-lg items-center text-center md:grid-cols-2 md:gap-2xl md:text-left">
                    <div
                        className={`flex flex-col justify-center order-2 md:order-1 home-intro-text ${
                            introVisible ? 'is-visible' : ''
                        }`}
                        id="home-text"
                    >
                        <span
                            className="text-brand-light font-medium tracking-wider mb-sm uppercase block text-sm"
                            id="home-greeting"
                        >
                            Welcome, I&apos;m
                        </span>
                        <h1 className="text-3xl font-bold min-h-15 flex items-center md:text-5xl md:min-h-20 max-md:justify-center">
                            <span id="typewriter" className="gradient-text">
                                {typedText}
                            </span>
                            <span className="animate-blink ml-0.5">|</span>
                        </h1>

                        <p
                            className="text-text-muted mb-xl max-w-125 text-lg/relaxed max-md:mx-auto"
                            id="home-description"
                        >
                            A passionate software developer creating elegant solutions for complex problems.
                        </p>

                        <nav
                            className="flex gap-md mt-sm social-links justify-center md:justify-start"
                            aria-label="Social media links"
                        />

                        <div className="flex gap-md mt-lg justify-center md:justify-start">
                            <button
                                type="button"
                                id="downloadCvBtn"
                                onClick={handleDownloadCv}
                                className="relative overflow-hidden border-none text-white font-medium cursor-pointer rounded-full transition-all duration-300 py-3 px-6 text-sm bg-linear-to-r from-brand-light to-brand-dark shadow-md hover:-translate-y-0.5 hover:shadow-glow group"
                            >
                                <span className="relative z-10 flex items-center gap-2">
                                    <i className="fas fa-download" aria-hidden="true" /> Download CV
                                </span>
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.3),transparent_60%)] opacity-0 transition-opacity duration-400 rounded-full group-hover:opacity-100" />
                            </button>
                            <a
                                href="#contact"
                                className="px-6 py-3 rounded-full font-medium text-sm transition-all duration-300 flex items-center gap-2 border border-brand-light text-brand-light bg-transparent hover:bg-brand-light hover:text-white hover:-translate-y-0.5 hover:shadow-md"
                            >
                                <i className="fas fa-paper-plane" aria-hidden="true" /> Contact Me
                            </a>
                        </div>
                    </div>

                    <div
                        className={`home-intro-lottie flex justify-center items-center order-1 w-full md:order-2 ${
                            introVisible ? 'is-visible' : ''
                        }`}
                        id="home-anim"
                    >
                        <div
                            ref={lottieContainerRef}
                            id="home-lottie-container"
                            style={{ width: '100%', maxWidth: '480px', aspectRatio: '1' }}
                            className="w-55 md:w-full"
                            role="img"
                            aria-label="Programming animation showing a developer at a computer"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
