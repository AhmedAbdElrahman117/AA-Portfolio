'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import SectionHeader from '@/components/common/SectionHeader';
import { sanitizeSafeUrl } from '@/lib/security';
import type { ContactInfo, SocialLinks } from '@/types/portfolio';

interface ContactSectionProps {
    contact: ContactInfo;
    social: SocialLinks;
}

const SOCIAL_META: Record<string, { icon: string; color: string }> = {
    linkedin: { icon: 'fa-linkedin-in', color: '#0A66C2' },
    github: { icon: 'fa-github', color: '#ffffff' },
    facebook: { icon: 'fa-facebook-f', color: '#1877F2' },
    whatsapp: { icon: 'fa-whatsapp', color: '#25D366' },
    instagram: { icon: 'fa-instagram', color: '#E4405F' },
};

function hexToShadowRgba(hexColor: string): string {
    let hex = hexColor.replace('#', '');
    if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    const r = parseInt(hex.substring(0, 2), 16) || 33;
    const g = parseInt(hex.substring(2, 4), 16) || 150;
    const b = parseInt(hex.substring(4, 6), 16) || 243;
    return `rgba(${r},${g},${b},0.4)`;
}

export default function ContactSection({ contact, social }: ContactSectionProps) {
    const sectionRef = useRef<HTMLElement | null>(null);
    const loadedAtRef = useRef<number>(Date.now());
    const lastSubmittedAtRef = useRef<number>(0);

    const [revealed, setRevealed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [honeypot, setHoneypot] = useState('');

    useEffect(() => {
        loadedAtRef.current = Date.now();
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

    const cleanPhone = String(contact.phone || '').replace(/[^\d+\s()-]/g, '');
    const cleanEmail = String(contact.email || '').trim();
    const safeMailto = sanitizeSafeUrl(`mailto:${cleanEmail}`, { allowMailtoTel: true, allowRelative: false });

    const socialEntries = Object.entries(social || {})
        .map(([key, value]) => ({
            key,
            meta: SOCIAL_META[key],
            href: sanitizeSafeUrl(String(value || ''), { allowRelative: false, autoHttps: true }),
        }))
        .filter((item) => item.meta && item.href);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (honeypot.trim().length > 0) {
            setName('');
            setEmail('');
            setSubject('');
            setMessage('');
            setHoneypot('');
            return;
        }

        const now = Date.now();
        if (now - loadedAtRef.current < 2500) {
            setStatus({ type: 'warning', text: 'Please take a moment before submitting your message.' });
            return;
        }
        if (now - lastSubmittedAtRef.current < 60000) {
            setStatus({ type: 'warning', text: 'Please wait a minute before sending another message.' });
            return;
        }

        setSubmitting(true);
        try {
            if (cleanEmail) {
                const body = `Name: ${name.trim().slice(0, 120)}\nEmail: ${email.trim().slice(0, 160)}\n\n${message
                    .trim()
                    .slice(0, 2000)}`;
                window.location.href = `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(
                    subject.trim().slice(0, 200)
                )}&body=${encodeURIComponent(body)}`;
            }
            lastSubmittedAtRef.current = Date.now();
            setStatus({
                type: 'success',
                text: 'Your email client has been opened with your message ready to send.',
            });
            setName('');
            setEmail('');
            setSubject('');
            setMessage('');
        } catch {
            setStatus({
                type: 'error',
                text: 'Oops! Something went wrong. Please email directly using the address shown.',
            });
        } finally {
            setSubmitting(false);
            window.setTimeout(() => setStatus(null), 5000);
        }
    };

    return (
        <section
            ref={sectionRef}
            id="contact"
            className="py-section relative bg-linear-to-b from-black/30 to-transparent overflow-hidden"
            style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 800px' }}
        >
            <div className="max-w-container mx-auto px-lg">
                <SectionHeader title="Contact Me" />

                <div className="grid grid-cols-1 gap-2xl mt-xl md:grid-cols-[1fr_1.5fr]">
                    {/* Left: Enhanced Get In Touch Card */}
                    <div
                        className={`contact-info-card relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d1017]/80 backdrop-blur-xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] flex flex-col transition-all duration-700 animate-slide-left ${
                            revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                        }`}
                    >
                        {/* Top Accent Hairline */}
                        <div
                            className="h-0.5 w-full bg-linear-to-r from-brand-light via-brand-dark to-brand-accent shrink-0"
                            aria-hidden="true"
                        />

                        {/* Subtle Ambient Corner Glow */}
                        <div
                            className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full opacity-40"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(33,150,243,0.18) 0%, rgba(103,58,183,0.08) 45%, transparent 72%)',
                            }}
                            aria-hidden="true"
                        />

                        <div className="relative flex flex-col justify-between flex-1 p-6 sm:p-8 gap-6">
                            <div>
                                {/* Header */}
                                <div className="contact-card-divider pb-5 mb-6 border-b border-white/8">
                                    <h3 className="text-xl font-bold gradient-text m-0 sm:text-2xl">Get In Touch</h3>
                                    <p className="text-xs text-text-muted mt-1.5 mb-0 leading-relaxed sm:text-sm">
                                        Prefer reaching out directly? Use any channel below or connect on social.
                                    </p>
                                </div>

                                {/* Contact Tiles */}
                                <div className="flex flex-col gap-3.5" id="contact-info-blocks">
                                    {/* Location */}
                                    <div className="contact-info-tile group flex items-center gap-4 p-3.5 rounded-xl bg-white/4 border border-white/8 transition-all duration-250 hover:border-brand-light/45 hover:bg-white/6 hover:-translate-y-0.5">
                                        <div className="contact-tile-icon rounded-xl flex items-center justify-center bg-brand-light/12 border border-brand-light/25 text-brand-light text-base transition-all duration-300 size-11 shrink-0 group-hover:bg-brand-light group-hover:border-brand-light group-hover:text-white group-hover:shadow-[0_0_18px_rgba(33,150,243,0.45)]">
                                            <i className="fas fa-location-dot" aria-hidden="true" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                                Location
                                            </span>
                                            <p
                                                className="text-sm font-semibold text-text-primary m-0 mt-0.5 truncate"
                                                id="contact-address"
                                            >
                                                {contact.address}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Phone */}
                                    <a
                                        href={cleanPhone ? `tel:${cleanPhone.replace(/\s+/g, '')}` : '#'}
                                        id="contact-phone"
                                        className="contact-info-tile group flex items-center gap-4 p-3.5 rounded-xl bg-white/4 border border-white/8 transition-all duration-250 hover:border-brand-light/45 hover:bg-white/6 hover:-translate-y-0.5"
                                    >
                                        <div className="contact-tile-icon rounded-xl flex items-center justify-center bg-brand-light/12 border border-brand-light/25 text-brand-light text-base transition-all duration-300 size-11 shrink-0 group-hover:bg-brand-light group-hover:border-brand-light group-hover:text-white group-hover:shadow-[0_0_18px_rgba(33,150,243,0.45)]">
                                            <i className="fas fa-phone" aria-hidden="true" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                                Phone
                                            </span>
                                            <span className="block text-sm font-semibold text-text-primary mt-0.5 truncate transition-colors group-hover:text-brand-light">
                                                {cleanPhone}
                                            </span>
                                        </div>
                                        <i
                                            className="fas fa-chevron-right text-xs text-text-muted opacity-50 transition-all duration-250 shrink-0 group-hover:opacity-100 group-hover:text-brand-light group-hover:translate-x-0.5"
                                            aria-hidden="true"
                                        />
                                    </a>

                                    {/* Email */}
                                    <a
                                        href={safeMailto || '#'}
                                        id="contact-email"
                                        className="contact-info-tile group flex items-center gap-4 p-3.5 rounded-xl bg-white/4 border border-white/8 transition-all duration-250 hover:border-brand-light/45 hover:bg-white/6 hover:-translate-y-0.5"
                                    >
                                        <div className="contact-tile-icon rounded-xl flex items-center justify-center bg-brand-light/12 border border-brand-light/25 text-brand-light text-base transition-all duration-300 size-11 shrink-0 group-hover:bg-brand-light group-hover:border-brand-light group-hover:text-white group-hover:shadow-[0_0_18px_rgba(33,150,243,0.45)]">
                                            <i className="fas fa-envelope" aria-hidden="true" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                                Email
                                            </span>
                                            <span className="block text-sm font-semibold text-text-primary mt-0.5 truncate transition-colors group-hover:text-brand-light">
                                                {cleanEmail}
                                            </span>
                                        </div>
                                        <i
                                            className="fas fa-chevron-right text-xs text-text-muted opacity-50 transition-all duration-250 shrink-0 group-hover:opacity-100 group-hover:text-brand-light group-hover:translate-x-0.5"
                                            aria-hidden="true"
                                        />
                                    </a>
                                </div>
                            </div>

                            {/* Follow Me Footer */}
                            <div className="contact-card-divider pt-5 border-t border-white/8">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3.5">
                                    Follow Me
                                </h4>
                                <div className="flex flex-wrap gap-3 contact-social-links">
                                    {socialEntries.map(({ key, meta, href }) => (
                                        <a
                                            key={key}
                                            href={href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            data-social={key}
                                            aria-label={key.charAt(0).toUpperCase() + key.slice(1)}
                                            style={
                                                {
                                                    '--hover-color': meta.color,
                                                    '--shadow-color': hexToShadowRgba(meta.color),
                                                } as CSSProperties
                                            }
                                            className={`group rounded-xl flex items-center justify-center bg-white/5 border border-white/10 text-text-primary text-base transition-all duration-250 size-11 hover:-translate-y-1 hover:bg-(--hover-color) hover:border-transparent hover:shadow-[0_8px_18px_-4px_var(--shadow-color)] ${
                                                key === 'github' ? 'hover:text-[#0f172a]' : 'hover:text-white'
                                            }`}
                                        >
                                            <i
                                                className={`fab ${meta.icon} transition-transform duration-250 group-hover:scale-110`}
                                                aria-hidden="true"
                                            />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Enhanced Contact Card */}
                    <div
                        className={`contact-form-card relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d1017]/80 backdrop-blur-xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] transition-all duration-700 delay-200 animate-slide-right ${
                            revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                        }`}
                    >
                        {/* Top Accent Hairline */}
                        <div
                            className="h-0.5 w-full bg-linear-to-r from-brand-light via-brand-dark to-brand-accent"
                            aria-hidden="true"
                        />

                        {/* Subtle Ambient Corner Sheen */}
                        <div
                            className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full opacity-40"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(33,150,243,0.18) 0%, rgba(103,58,183,0.08) 45%, transparent 72%)',
                            }}
                            aria-hidden="true"
                        />

                        <div className="relative p-6 sm:p-8">
                            {/* Card Header */}
                            <div className="contact-card-divider flex flex-wrap items-start justify-between gap-3 pb-5 mb-6 border-b border-white/8">
                                <div>
                                    <h3 className="text-lg font-bold text-text-primary tracking-tight sm:text-xl">
                                        Send a Message
                                    </h3>
                                    <p className="text-xs text-text-muted mt-1 sm:text-sm">
                                        Have a project in mind or want to collaborate? Drop me a note.
                                    </p>
                                </div>
                                <span className="contact-badge inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shrink-0">
                                    <span className="relative flex size-2" aria-hidden="true">
                                        <span className="animate-ping absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full size-2 bg-emerald-400" />
                                    </span>
                                    Available for work
                                </span>
                            </div>

                            <form
                                id="publicContactForm"
                                onSubmit={handleSubmit}
                                className={`flex flex-col gap-5 ${submitting ? 'opacity-50 pointer-events-none' : ''}`}
                                aria-label="Contact form"
                            >
                                {/* Bot honeypot */}
                                <div className="hidden" aria-hidden="true">
                                    <label htmlFor="website_url">Website</label>
                                    <input
                                        type="text"
                                        id="website_url"
                                        name="website_url"
                                        value={honeypot}
                                        onChange={(e) => setHoneypot(e.target.value)}
                                        tabIndex={-1}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="name"
                                            className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
                                        >
                                            Your Name
                                        </label>
                                        <div className="relative group">
                                            <i
                                                className="contact-field-icon fas fa-user absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-text-muted transition-colors group-focus-within:text-brand-light pointer-events-none"
                                                aria-hidden="true"
                                            />
                                            <input
                                                type="text"
                                                id="name"
                                                name="name"
                                                required
                                                maxLength={120}
                                                autoComplete="name"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder="John Doe"
                                                className="contact-input w-full h-11 pl-10 pr-4 rounded-xl bg-white/4 border border-white/12 text-text-primary text-sm placeholder:text-text-muted/70 transition-all duration-200 hover:border-white/25 focus:outline-none focus:border-brand-light focus:ring-4 focus:ring-brand-light/15"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="email"
                                            className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
                                        >
                                            Your Email
                                        </label>
                                        <div className="relative group">
                                            <i
                                                className="contact-field-icon fas fa-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-text-muted transition-colors group-focus-within:text-brand-light pointer-events-none"
                                                aria-hidden="true"
                                            />
                                            <input
                                                type="email"
                                                id="email"
                                                name="email"
                                                required
                                                maxLength={160}
                                                autoComplete="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="john@example.com"
                                                className="contact-input w-full h-11 pl-10 pr-4 rounded-xl bg-white/4 border border-white/12 text-text-primary text-sm placeholder:text-text-muted/70 transition-all duration-200 hover:border-white/25 focus:outline-none focus:border-brand-light focus:ring-4 focus:ring-brand-light/15"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="subject"
                                        className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
                                    >
                                        Subject
                                    </label>
                                    <div className="relative group">
                                        <i
                                            className="contact-field-icon fas fa-tag absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-text-muted transition-colors group-focus-within:text-brand-light pointer-events-none"
                                            aria-hidden="true"
                                        />
                                        <input
                                            type="text"
                                            id="subject"
                                            name="subject"
                                            required
                                            maxLength={200}
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            placeholder="Mobile App / Freelance Inquiry"
                                            className="contact-input w-full h-11 pl-10 pr-4 rounded-xl bg-white/4 border border-white/12 text-text-primary text-sm placeholder:text-text-muted/70 transition-all duration-200 hover:border-white/25 focus:outline-none focus:border-brand-light focus:ring-4 focus:ring-brand-light/15"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <label
                                            htmlFor="message"
                                            className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
                                        >
                                            Message
                                        </label>
                                        <span className="text-[11px] text-text-muted tabular-nums">
                                            {message.length} / 2000
                                        </span>
                                    </div>
                                    <div className="relative group">
                                        <i
                                            className="contact-field-icon fas fa-comment-dots absolute left-3.5 top-3.5 text-xs text-text-muted transition-colors group-focus-within:text-brand-light pointer-events-none"
                                            aria-hidden="true"
                                        />
                                        <textarea
                                            id="message"
                                            name="message"
                                            required
                                            maxLength={2000}
                                            rows={5}
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            placeholder="Tell me about your project, timeline, or ideas..."
                                            className="contact-input w-full pl-10 pr-4 py-3 rounded-xl bg-white/4 border border-white/12 text-text-primary text-sm leading-relaxed placeholder:text-text-muted/70 resize-none min-h-32 transition-all duration-200 hover:border-white/25 focus:outline-none focus:border-brand-light focus:ring-4 focus:ring-brand-light/15"
                                        />
                                    </div>
                                </div>

                                <div className="contact-card-divider flex flex-col-reverse gap-3 pt-4 border-t border-white/8 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-xs text-text-muted flex items-center gap-2 m-0">
                                        <i className="fas fa-shield-alt text-brand-light text-xs" aria-hidden="true" />
                                        Opens your default email app — no data stored
                                    </p>

                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="w-full sm:w-auto relative overflow-hidden border-none text-white font-semibold cursor-pointer rounded-xl transition-all duration-250 py-3 px-7 text-sm bg-linear-to-r from-brand-light to-brand-dark shadow-[0_8px_24px_-6px_rgba(33,150,243,0.5)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-6px_rgba(33,150,243,0.65)] active:translate-y-0 group"
                                    >
                                        <span className="relative z-10 flex items-center justify-center gap-2">
                                            {submitting ? (
                                                <>
                                                    <i className="fas fa-spinner fa-spin text-xs" aria-hidden="true" />
                                                    Opening mail client...
                                                </>
                                            ) : (
                                                <>
                                                    <i
                                                        className="fas fa-paper-plane text-xs transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                                        aria-hidden="true"
                                                    />
                                                    Send Message
                                                </>
                                            )}
                                        </span>
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.28),transparent_60%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                                    </button>
                                </div>

                                {status && (
                                    <div
                                        id="formStatus"
                                        className={`mt-1 text-sm px-4 py-2.5 rounded-xl text-center font-medium block border ${
                                            status.type === 'success'
                                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                                : status.type === 'warning'
                                                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                                : 'bg-red-500/15 text-red-400 border-red-500/30'
                                        }`}
                                    >
                                        {status.text}
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
