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
                    {/* Left: Info */}
                    <div
                        className={`flex flex-col gap-xl transition-all duration-700 animate-slide-left ${
                            revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                        }`}
                    >
                        <div className="flex flex-col gap-lg" id="contact-info-blocks">
                            <h3 className="text-2xl font-bold gradient-text mb-2">Get In Touch</h3>

                            <div className="flex items-start gap-md group">
                                <div className="rounded-full flex items-center justify-center bg-white/5 border border-border text-brand-light text-xl transition-all duration-300 size-2xl group-hover:bg-brand-light group-hover:text-white group-hover:shadow-[0_0_15px_rgba(33,150,243,0.5)] group-hover:-translate-y-1">
                                    <i className="fas fa-location-dot" aria-hidden="true" />
                                </div>
                                <div className="flex flex-col justify-center h-12">
                                    <h4 className="text-base font-bold text-text-primary m-0">Location</h4>
                                    <p className="text-sm text-text-muted m-0" id="contact-address">
                                        {contact.address}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-md group">
                                <div className="rounded-full flex items-center justify-center bg-white/5 border border-border text-brand-light text-xl transition-all duration-300 size-2xl group-hover:bg-brand-light group-hover:text-white group-hover:shadow-[0_0_15px_rgba(33,150,243,0.5)] group-hover:-translate-y-1">
                                    <i className="fas fa-phone" aria-hidden="true" />
                                </div>
                                <div className="flex flex-col justify-center h-12">
                                    <h4 className="text-base font-bold text-text-primary m-0">Phone</h4>
                                    <a
                                        href={cleanPhone ? `tel:${cleanPhone.replace(/\s+/g, '')}` : '#'}
                                        className="text-sm text-text-muted transition-colors hover:text-brand-light"
                                        id="contact-phone"
                                    >
                                        {cleanPhone}
                                    </a>
                                </div>
                            </div>

                            <div className="flex items-start gap-md group">
                                <div className="rounded-full flex items-center justify-center bg-white/5 border border-border text-brand-accent text-xl transition-all duration-300 size-2xl group-hover:bg-brand-accent group-hover:text-white group-hover:shadow-[0_0_15px_rgba(233,30,99,0.5)] group-hover:-translate-y-1">
                                    <i className="fas fa-envelope" aria-hidden="true" />
                                </div>
                                <div className="flex flex-col justify-center h-12">
                                    <h4 className="text-base font-bold text-text-primary m-0">Email</h4>
                                    <a
                                        href={safeMailto || '#'}
                                        className="text-sm text-text-muted transition-colors hover:text-brand-accent"
                                        id="contact-email"
                                    >
                                        {cleanEmail}
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div className="mt-lg">
                            <h4 className="text-xl font-bold text-text-primary mb-md">Follow Me</h4>
                            <div className="flex gap-md contact-social-links">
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
                                        className={`group rounded-full flex items-center justify-center bg-white/5 border border-border text-text-primary text-sm transition-all duration-300 size-10 hover:-translate-y-1 hover:bg-(--hover-color) hover:border-transparent hover:shadow-[0_5px_15px_var(--shadow-color)] ${
                                            key === 'github' ? 'hover:text-[#0f172a]' : 'hover:text-white'
                                        }`}
                                    >
                                        <i
                                            className={`fab ${meta.icon} transition-transform duration-300 group-hover:scale-110`}
                                            aria-hidden="true"
                                        />
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: Form */}
                    <div
                        className={`glass-effect p-xl rounded-2xl transition-all duration-700 delay-200 animate-slide-right ${
                            revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                        }`}
                    >
                        <form
                            id="publicContactForm"
                            onSubmit={handleSubmit}
                            className={`flex flex-col gap-lg ${submitting ? 'opacity-50 pointer-events-none' : ''}`}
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

                            <div className="grid grid-cols-1 gap-lg relative z-0 sm:grid-cols-2">
                                <div className="relative">
                                    <input
                                        type="text"
                                        id="name"
                                        name="name"
                                        required
                                        maxLength={120}
                                        autoComplete="name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="peer w-full bg-transparent border-b border-white/20 px-0 py-sm text-text-primary text-base transition-colors placeholder-transparent focus:outline-none focus:border-brand-light"
                                        placeholder="Name"
                                    />
                                    <label
                                        htmlFor="name"
                                        className="absolute left-0 top-sm text-text-muted text-base transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-brand-light peer-valid:-top-5 peer-valid:text-xs"
                                    >
                                        Your Name
                                    </label>
                                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-linear-to-r from-brand-light to-brand-dark transition-all duration-300 peer-focus:w-full" />
                                </div>
                                <div className="relative">
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        required
                                        maxLength={160}
                                        autoComplete="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="peer w-full bg-transparent border-b border-white/20 px-0 py-sm text-text-primary text-base transition-colors placeholder-transparent focus:outline-none focus:border-brand-light"
                                        placeholder="Email"
                                    />
                                    <label
                                        htmlFor="email"
                                        className="absolute left-0 top-sm text-text-muted text-base transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-brand-light peer-valid:-top-5 peer-valid:text-xs"
                                    >
                                        Your Email
                                    </label>
                                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-linear-to-r from-brand-light to-brand-dark transition-all duration-300 peer-focus:w-full" />
                                </div>
                            </div>

                            <div className="relative">
                                <input
                                    type="text"
                                    id="subject"
                                    name="subject"
                                    required
                                    maxLength={200}
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    className="peer w-full bg-transparent border-b border-white/20 px-0 py-sm text-text-primary text-base transition-colors placeholder-transparent focus:outline-none focus:border-brand-light"
                                    placeholder="Subject"
                                />
                                <label
                                    htmlFor="subject"
                                    className="absolute left-0 top-sm text-text-muted text-base transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-brand-light peer-valid:-top-5 peer-valid:text-xs"
                                >
                                    Subject
                                </label>
                                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-linear-to-r from-brand-light to-brand-dark transition-all duration-300 peer-focus:w-full" />
                            </div>

                            <div className="relative mt-2">
                                <textarea
                                    id="message"
                                    name="message"
                                    required
                                    maxLength={2000}
                                    rows={5}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    className="peer w-full bg-transparent border-b border-white/20 px-0 py-sm text-text-primary text-base transition-colors placeholder-transparent resize-y min-h-section focus:outline-none focus:border-brand-light"
                                    placeholder="Message"
                                />
                                <label
                                    htmlFor="message"
                                    className="absolute left-0 top-sm text-text-muted text-base transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-brand-light peer-valid:-top-5 peer-valid:text-xs"
                                >
                                    Message
                                </label>
                                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-linear-to-r from-brand-light to-brand-dark transition-all duration-300 peer-focus:w-full" />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="self-start mt-md relative overflow-hidden border-none text-white font-medium cursor-pointer rounded-full transition-all duration-300 py-3 px-8 text-sm bg-linear-to-r from-brand-light to-brand-dark shadow-md hover:-translate-y-0.5 hover:shadow-glow group"
                            >
                                <span className="relative z-10 flex items-center gap-2">
                                    {submitting ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin text-xs" aria-hidden="true" /> Opening
                                            mail client...
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-paper-plane text-xs" aria-hidden="true" /> Send Message
                                        </>
                                    )}
                                </span>
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.3),transparent_60%)] opacity-0 transition-opacity duration-400 rounded-full group-hover:opacity-100" />
                            </button>

                            {status && (
                                <div
                                    id="formStatus"
                                    className={`mt-4 text-sm px-4 py-2 rounded-lg text-center font-medium block border ${
                                        status.type === 'success'
                                            ? 'bg-green-500/20 text-green-400 border-green-500/30'
                                            : status.type === 'warning'
                                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                                            : 'bg-red-500/20 text-red-400 border-red-500/30'
                                    }`}
                                >
                                    {status.text}
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
}
