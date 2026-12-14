'use client';

import { useEffect, useRef, useState } from 'react';

interface SectionHeaderProps {
    title: string;
}

export default function SectionHeader({ title }: SectionHeaderProps) {
    const ref = useRef<HTMLElement | null>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setVisible(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setVisible(true);
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <header
            ref={ref}
            className={`text-center mb-15 relative z-10 w-fit mx-auto transition-all duration-700 section-header ${
                visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
        >
            <h2 className="text-3xl font-bold text-text-primary capitalize mb-2.5 m-0 tracking-wide md:text-4xl">
                {title}
            </h2>
            <div
                className="w-1/2 h-1 mx-auto bg-linear-to-r from-brand-light to-brand-dark rounded-full relative overflow-hidden"
                aria-hidden="true"
            >
                <div
                    className="absolute top-0 left-0 w-1/2 h-full bg-white/30 rounded-full animate-shimmer"
                    style={{ backgroundSize: '200% 100%' }}
                />
            </div>
        </header>
    );
}
