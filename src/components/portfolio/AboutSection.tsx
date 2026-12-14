'use client';

import { useEffect, useRef, useState } from 'react';
import SectionHeader from '@/components/common/SectionHeader';
import { optimizeImageUrl, buildCloudinarySrcSet } from '@/lib/imageOptimizer';
import { sanitizeSafeUrl, stripHtmlTags } from '@/lib/security';
import type { AboutProfile } from '@/types/portfolio';

interface AboutSectionProps {
    about: AboutProfile;
}

export default function AboutSection({ about }: AboutSectionProps) {
    const imgWrapRef = useRef<HTMLDivElement | null>(null);
    const textWrapRef = useRef<HTMLDivElement | null>(null);
    const [imgVisible, setImgVisible] = useState(false);
    const [textVisible, setTextVisible] = useState(false);

    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined') {
            setImgVisible(true);
            setTextVisible(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        if (entry.target === imgWrapRef.current) setImgVisible(true);
                        if (entry.target === textWrapRef.current) setTextVisible(true);
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1 }
        );
        if (imgWrapRef.current) observer.observe(imgWrapRef.current);
        if (textWrapRef.current) observer.observe(textWrapRef.current);
        return () => observer.disconnect();
    }, []);

    const paragraphs =
        about.paragraphs && about.paragraphs.length > 0
            ? about.paragraphs
            : (about.description || '').split('\n\n').filter(Boolean);
    const highlightName = stripHtmlTags(about.title || about.fullName || '').trim();

    const safeImg = sanitizeSafeUrl(
        optimizeImageUrl(about.image, {
            width: 520,
            height: 520,
            crop: 'fill',
            gravity: 'face',
        })
    );
    const srcSet = buildCloudinarySrcSet(about.image, [320, 520, 800], {
        crop: 'fill',
        gravity: 'face',
    });

    return (
        <section
            id="about"
            className="py-section relative overflow-hidden bg-linear-to-b from-transparent to-black/30"
            style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 800px' }}
        >
            <div className="max-w-container mx-auto px-lg">
                <SectionHeader title="About Me" />

                <div className="grid grid-cols-1 gap-xl items-center mt-xl md:grid-cols-2 md:gap-15">
                    <div
                        ref={imgWrapRef}
                        className={`about-img relative w-full max-w-75 mx-auto aspect-square flex items-center justify-center transition-all duration-800 md:max-w-100 ${
                            imgVisible
                                ? 'opacity-100 translate-y-0 md:translate-x-0'
                                : 'opacity-0 -translate-y-8 md:translate-y-0 md:-translate-x-12.5'
                        }`}
                    >
                        <div className="absolute inset-0 bg-secondary backdrop-blur-[10px] border border-border rounded-xl -rotate-6 transition-transform duration-500 hover:rotate-0" />
                        <div className="group relative rounded-xl overflow-hidden shadow-lg border-2 border-white/10 size-full">
                            {safeImg && (
                                <img
                                    src={safeImg}
                                    srcSet={srcSet || undefined}
                                    sizes={srcSet ? '(max-width: 768px) 300px, 400px' : undefined}
                                    alt={`${highlightName || 'Ahmed Abdelrahman'} — Flutter Developer`}
                                    width={400}
                                    height={400}
                                    className="object-cover transition-transform duration-500 size-full group-hover:scale-110"
                                    loading="eager"
                                    decoding="async"
                                    id="about-image-element"
                                />
                            )}
                            <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                        </div>
                    </div>

                    <div
                        ref={textWrapRef}
                        className={`about-text flex flex-col gap-lg transition-all duration-800 delay-200 ${
                            textVisible
                                ? 'opacity-100 translate-y-0 md:translate-x-0'
                                : 'opacity-0 translate-y-8 md:translate-y-0 md:translate-x-12.5'
                        }`}
                    >
                        <div id="about-text-container">
                            {paragraphs.map((raw, i) => {
                                const text = stripHtmlTags(raw);
                                if (i === 0 && highlightName && text.includes(highlightName)) {
                                    const idx = text.indexOf(highlightName);
                                    return (
                                        <p key={i} className="text-text-muted mb-6 text-base/relaxed">
                                            {text.slice(0, idx)}
                                            <strong className="gradient-text font-semibold text-lg">
                                                {highlightName}
                                            </strong>
                                            {text.slice(idx + highlightName.length)}
                                        </p>
                                    );
                                }
                                return (
                                    <p key={i} className="text-text-muted mb-6 text-base/relaxed">
                                        {text}
                                    </p>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
