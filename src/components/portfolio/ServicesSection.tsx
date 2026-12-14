'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import SectionHeader from '@/components/common/SectionHeader';
import { sanitizeIconClass } from '@/lib/security';
import type { ServiceItem } from '@/types/portfolio';

interface ServicesSectionProps {
    services: ServiceItem[];
}

export default function ServicesSection({ services }: ServicesSectionProps) {
    const sectionRef = useRef<HTMLElement | null>(null);
    const [revealed, setRevealed] = useState(false);

    useEffect(() => {
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setRevealed(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setRevealed(true);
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
        <section
            ref={sectionRef}
            id="services"
            className="py-section relative bg-linear-to-b from-black/30 to-transparent overflow-hidden"
            style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 800px' }}
        >
            <div className="max-w-container mx-auto px-lg">
                <SectionHeader title="My Services" />

                <div className="services-grid" id="services-grid">
                    {services.map((service, index) => (
                        <div
                            key={service.id ?? `${service.title}_${index}`}
                            className={`service-card animate-on-scroll ${revealed ? 'visible' : ''}`}
                            style={{ '--stagger': index } as CSSProperties}
                        >
                            <div className="service-icon">
                                <i className={sanitizeIconClass(service.icon, 'fas fa-star')} aria-hidden="true" />
                            </div>
                            <h3 className="gradient-text">{service.title}</h3>
                            <p>{service.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
