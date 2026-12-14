'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import SectionHeader from '@/components/common/SectionHeader';
import { optimizeImageUrl, buildCloudinarySrcSet } from '@/lib/imageOptimizer';
import { sanitizeSafeUrl } from '@/lib/security';
import type { ProjectItem, CertificateItem } from '@/types/portfolio';

interface PortfolioSectionProps {
    projects: ProjectItem[];
    certificates: CertificateItem[];
}

export default function PortfolioSection({ projects, certificates }: PortfolioSectionProps) {
    const sectionRef = useRef<HTMLElement | null>(null);
    const [activeTab, setActiveTab] = useState<'projects' | 'certificates'>('projects');
    const [revealed, setRevealed] = useState(false);

    // Project Details Modal state (displayProject stays mounted until closing animation completes)
    const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
    const [displayProject, setDisplayProject] = useState<ProjectItem | null>(null);
    const [modalMounted, setModalMounted] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [heroSrc, setHeroSrc] = useState('');

    // Full-screen Image Preview Lightbox state (mounted only on client interaction -> zero hydration mismatch)
    const [previewSrc, setPreviewSrc] = useState('');
    const [previewMounted, setPreviewMounted] = useState(false);
    const [previewVisible, setPreviewVisible] = useState(false);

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
            { threshold: 0.08 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Modal open/close animation + hi-res Cloudinary upgrade
    useEffect(() => {
        let raf1 = 0;
        let raf2 = 0;
        let closeTimer = 0;
        let cancelled = false;

        if (selectedProject) {
            const thumb = sanitizeSafeUrl(
                optimizeImageUrl(selectedProject.image, { width: 600, crop: 'fill', gravity: 'auto' })
            );
            const hiResUrl = sanitizeSafeUrl(optimizeImageUrl(selectedProject.image, { width: 960 }));
            setDisplayProject(selectedProject);
            setHeroSrc(thumb);
            setModalMounted(true);

            raf1 = requestAnimationFrame(() => {
                raf2 = requestAnimationFrame(() => {
                    setModalVisible(true);
                });
            });

            if (hiResUrl && hiResUrl !== thumb) {
                const img = new Image();
                img.src = hiResUrl;
                img.decode()
                    .then(() => {
                        if (!cancelled) setHeroSrc(hiResUrl);
                    })
                    .catch(() => {});
            }
        } else {
            setModalVisible(false);
            closeTimer = window.setTimeout(() => {
                setModalMounted(false);
                setDisplayProject(null);
            }, 250);
        }

        return () => {
            cancelled = true;
            if (raf1) cancelAnimationFrame(raf1);
            if (raf2) cancelAnimationFrame(raf2);
            if (closeTimer) clearTimeout(closeTimer);
        };
    }, [selectedProject]);

    // Lock scroll while modal or lightbox is mounted (prevents scrollbar reflow stutter during close)
    useEffect(() => {
        const locked = Boolean(modalMounted || previewMounted);
        document.body.style.overflow = locked ? 'hidden' : '';
        document.documentElement.style.overflow = locked ? 'hidden' : '';

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (previewVisible) {
                    closeImagePreview();
                } else if (selectedProject) {
                    setSelectedProject(null);
                }
            }
        };

        if (selectedProject || previewVisible) {
            document.addEventListener('keydown', onKeyDown);
        }
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = '';
            document.documentElement.style.overflow = '';
        };
    }, [modalMounted, previewMounted, selectedProject, previewVisible]);

    const openImagePreview = (src: string) => {
        const safe = sanitizeSafeUrl(src);
        if (!safe) return;
        setPreviewSrc(safe);
        setPreviewMounted(true);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                setPreviewVisible(true);
            });
        });
    };

    const closeImagePreview = () => {
        setPreviewVisible(false);
        window.setTimeout(() => {
            setPreviewMounted(false);
        }, 210);
    };

    const modalProject = displayProject;
    const safeGithub = modalProject
        ? sanitizeSafeUrl(modalProject.github || '', { allowRelative: false, autoHttps: true })
        : '';
    const safeStore = modalProject
        ? sanitizeSafeUrl(modalProject.store || '', { allowRelative: false, autoHttps: true })
        : '';

    return (
        <section
            ref={sectionRef}
            id="portfolio"
            className="py-section relative bg-linear-to-b from-transparent to-black/30"
            style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 1200px' }}
        >
            <div className="max-w-container mx-auto px-lg">
                <SectionHeader title="My Portfolio" />

                {/* Tab Navigation */}
                <div
                    className={`portfolio-tabs transition-all duration-700 ${
                        revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                    }`}
                    role="tablist"
                    aria-label="Portfolio categories"
                >
                    <button
                        type="button"
                        className={`tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
                        role="tab"
                        aria-selected={activeTab === 'projects'}
                        aria-controls="projects-tab"
                        id="tab-projects"
                        onClick={() => setActiveTab('projects')}
                    >
                        Projects
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${activeTab === 'certificates' ? 'active' : ''}`}
                        role="tab"
                        aria-selected={activeTab === 'certificates'}
                        aria-controls="certificates-tab"
                        id="tab-certificates"
                        onClick={() => setActiveTab('certificates')}
                    >
                        Certificates
                    </button>
                </div>

                {/* Projects Tab */}
                <div
                    className={`tab-content ${activeTab === 'projects' ? 'active' : ''}`}
                    id="projects-tab"
                    role="tabpanel"
                    aria-labelledby="tab-projects"
                >
                    <div className="projects-grid" id="projects-grid">
                        {projects.map((project, i) => {
                            const imgSrc = sanitizeSafeUrl(
                                optimizeImageUrl(project.image, { width: 600, crop: 'fill', gravity: 'auto' })
                            );
                            const imgSrcSet = buildCloudinarySrcSet(project.image, [360, 600, 900], {
                                crop: 'fill',
                                gravity: 'auto',
                            });
                            const shortDesc =
                                project.description.length > 100
                                    ? project.description.substring(0, 100) + '...'
                                    : project.description;

                            return (
                                <div
                                    key={project.id ?? i}
                                    className={`project-card animate-lazy-card ${revealed ? 'visible' : ''}`}
                                    style={{ '--stagger': i % 3 } as CSSProperties}
                                    onClick={() => setSelectedProject(project)}
                                >
                                    <div className="project-image">
                                        {imgSrc && (
                                            <img
                                                src={imgSrc}
                                                srcSet={imgSrcSet || undefined}
                                                sizes={
                                                    imgSrcSet
                                                        ? '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 360px'
                                                        : undefined
                                                }
                                                alt={project.title}
                                                width={600}
                                                height={375}
                                                loading="lazy"
                                                decoding="async"
                                                crossOrigin="anonymous"
                                            />
                                        )}
                                    </div>
                                    <div className="project-info">
                                        <h3>{project.title.split(' - ')[0]}</h3>
                                        {project.technologies && project.technologies.length > 0 && (
                                            <div className="project-tags">
                                                {project.technologies.slice(0, 3).map((tech, tIdx) => (
                                                    <span key={tIdx}>{tech}</span>
                                                ))}
                                            </div>
                                        )}
                                        <p className="project-description">{shortDesc}</p>
                                        <button
                                            type="button"
                                            className="btn view-project view-details-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedProject(project);
                                            }}
                                        >
                                            View Details
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Certificates Tab */}
                <div
                    className={`tab-content ${activeTab === 'certificates' ? 'active' : ''}`}
                    id="certificates-tab"
                    role="tabpanel"
                    aria-labelledby="tab-certificates"
                >
                    <div className="certificates-grid" id="certificates-grid">
                        {certificates.map((cert, i) => {
                            const imgSrc = sanitizeSafeUrl(
                                optimizeImageUrl(cert.image, { width: 520, crop: 'fill', gravity: 'auto' })
                            );
                            const imgSrcSet = buildCloudinarySrcSet(cert.image, [360, 520, 780], {
                                crop: 'fill',
                                gravity: 'auto',
                            });
                            const fullImgSrc = sanitizeSafeUrl(optimizeImageUrl(cert.image, { width: 1400 }));
                            const safeCertUrl = sanitizeSafeUrl(cert.url || cert.link || '', {
                                allowRelative: false,
                                autoHttps: true,
                            });
                            const hasLink = safeCertUrl.length > 0;

                            const innerContent = (
                                <div className="certificate-image">
                                    {imgSrc && (
                                        <img
                                            src={imgSrc}
                                            srcSet={imgSrcSet || undefined}
                                            sizes={
                                                imgSrcSet
                                                    ? '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 360px'
                                                    : undefined
                                            }
                                            alt={cert.title}
                                            width={520}
                                            height={325}
                                            loading="lazy"
                                            decoding="async"
                                            crossOrigin="anonymous"
                                        />
                                    )}
                                    <div className="certificate-overlay">
                                        <span className="px-4">{cert.title}</span>
                                        {hasLink && (
                                            <span className="view-btn">
                                                View Certificate{' '}
                                                <i className="fas fa-external-link-alt ml-1" aria-hidden="true" />
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );

                            if (hasLink) {
                                return (
                                    <a
                                        key={cert.id ?? `${cert.title}_${i}`}
                                        href={safeCertUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`certificate-card animate-lazy-card ${revealed ? 'visible' : ''}`}
                                        style={{ '--stagger': i % 3 } as CSSProperties}
                                    >
                                        {innerContent}
                                    </a>
                                );
                            }

                            return (
                                <div
                                    key={cert.id ?? `${cert.title}_${i}`}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Preview certificate: ${cert.title}`}
                                    onClick={() => openImagePreview(fullImgSrc)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            openImagePreview(fullImgSrc);
                                        }
                                    }}
                                    className={`certificate-card animate-lazy-card cursor-pointer ${
                                        revealed ? 'visible' : ''
                                    }`}
                                    style={{ '--stagger': i % 3 } as CSSProperties}
                                >
                                    {innerContent}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Project Details Modal via Portal */}
            {modalMounted &&
                modalProject &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        id="project-modal"
                        className={`fixed inset-0 z-1100 flex items-end justify-center sm:items-center sm:p-6 md:p-8 ${
                            modalVisible ? 'pointer-events-auto' : 'pointer-events-none'
                        }`}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="project-modal-title"
                    >
                        <div
                            className={`fixed inset-0 bg-black/75 will-change-[opacity] transition-opacity ${
                                modalVisible ? 'duration-250 ease-out opacity-100' : 'duration-200 ease-out opacity-0'
                            }`}
                            aria-hidden="true"
                        />

                        <div
                            id="modal-content"
                            style={{ contain: 'layout style paint', backfaceVisibility: 'hidden' }}
                            className={`relative z-10 w-full max-h-[92dvh] flex flex-col bg-[#0e1015] border border-white/12 rounded-t-[26px] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden transform-gpu will-change-[transform,opacity] transition-[transform,opacity] sm:max-w-205 sm:max-h-[88dvh] sm:rounded-2xl ${
                                modalVisible
                                    ? 'duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] translate-y-0 opacity-100 sm:scale-100'
                                    : 'duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] translate-y-10 opacity-0 sm:translate-y-3 sm:scale-[0.96] pointer-events-none'
                            }`}
                        >
                            <div className="h-0.5 w-full bg-linear-to-r from-brand-light via-brand-dark to-brand-accent opacity-90 shrink-0" />

                            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                                <div className="w-10 h-1 rounded-full bg-white/20" />
                            </div>

                            <div className="flex items-center justify-between gap-4 px-5 pt-3 pb-4 border-b border-white/8 shrink-0 sm:px-6 sm:pt-5">
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <div className="rounded-xl bg-linear-to-br from-brand-light/20 to-brand-dark/25 text-brand-light border border-brand-light/30 flex items-center justify-center shrink-0 size-10">
                                        <i className="fas fa-folder-open text-base" aria-hidden="true" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2
                                            id="project-modal-title"
                                            className="font-semibold text-white tracking-tight truncate text-lg/snug sm:text-[19px]"
                                        >
                                            {modalProject.title || 'Project Details'}
                                        </h2>
                                    </div>
                                </div>

                                <button
                                    id="close-modal"
                                    type="button"
                                    onClick={() => setSelectedProject(null)}
                                    aria-label="Close project details"
                                    className="rounded-xl bg-white/4 border border-white/8 text-text-secondary flex items-center justify-center transition-all duration-150 shrink-0 cursor-pointer size-9 hover:bg-red-500 hover:border-red-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                                >
                                    <i className="fas fa-times text-sm" aria-hidden="true" />
                                </button>
                            </div>

                            <div
                                id="modal-body"
                                className="dialog-scroll flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
                            >
                                <div className="flex flex-col gap-6">
                                    {heroSrc && (
                                        <div className="w-full h-52.5 rounded-2xl overflow-hidden relative border border-white/10 bg-black/40 sm:h-72.5">
                                            <img
                                                id="modal-hero-img"
                                                src={heroSrc}
                                                alt={modalProject.title}
                                                className="object-cover size-full"
                                                decoding="async"
                                            />
                                            <div className="modal-hero-vignette absolute inset-0 bg-linear-to-t from-[#0e1015]/80 via-transparent to-transparent pointer-events-none" />
                                        </div>
                                    )}

                                    {(modalProject.technologies || modalProject.tags || []).length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {(modalProject.technologies || modalProject.tags).map((tag, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-3 py-1 rounded-full bg-brand-light/15 border border-brand-light/25 text-brand-light text-xs font-medium sm:text-[13px]"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <p className="text-white/80 whitespace-pre-line m-0 text-sm/relaxed sm:text-[15px]">
                                        {modalProject.details || modalProject.description}
                                    </p>

                                    {modalProject.features && modalProject.features.length > 0 && (
                                        <div className="pt-4 border-t border-white/8">
                                            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3.5 flex items-center gap-2">
                                                <i className="fas fa-star text-brand-light text-xs" aria-hidden="true" />
                                                Key Features
                                            </h3>
                                            <ul className="list-none p-0 m-0 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                                {modalProject.features.map((f, idx) => (
                                                    <li
                                                        key={idx}
                                                        className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/3 border border-white/7 text-xs text-white/85 sm:text-sm"
                                                    >
                                                        <i
                                                            className="fas fa-check-circle text-emerald-400 mt-0.5 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                        <span>{f}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {modalProject.packages && modalProject.packages.length > 0 && (
                                        <div className="pt-4 border-t border-white/8">
                                            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                                                <i className="fas fa-cube text-brand-light text-xs" aria-hidden="true" />
                                                Packages &amp; Tools
                                            </h3>
                                            <div className="flex flex-wrap gap-2">
                                                {modalProject.packages.map((p, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="px-3 py-1 rounded-lg bg-white/4 border border-white/10 text-text-secondary text-xs font-mono"
                                                    >
                                                        {p}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {modalProject.screenshots && modalProject.screenshots.length > 0 && (
                                        <div className="pt-4 border-t border-white/8">
                                            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3.5 flex items-center gap-2">
                                                <i
                                                    className="fas fa-images text-brand-light text-xs"
                                                    aria-hidden="true"
                                                />
                                                Screenshots
                                                <span className="text-[11px] font-normal normal-case text-text-muted ml-1">
                                                    (Click to enlarge)
                                                </span>
                                            </h3>
                                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                                {modalProject.screenshots.map((shot, idx) => {
                                                    const raw =
                                                        typeof shot === 'string'
                                                            ? shot
                                                            : shot.image || shot.url || '';
                                                    const thumb = sanitizeSafeUrl(
                                                        optimizeImageUrl(raw, {
                                                            width: 640,
                                                            crop: 'fill',
                                                            gravity: 'auto',
                                                        })
                                                    );
                                                    const full = sanitizeSafeUrl(
                                                        optimizeImageUrl(raw, { width: 1400 })
                                                    );
                                                    if (!thumb) return null;
                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => openImagePreview(full || thumb)}
                                                            className="screenshot-img group relative rounded-xl overflow-hidden border border-white/10 bg-black/40 aspect-video cursor-pointer hover:border-brand-light/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
                                                        >
                                                            <img
                                                                src={thumb}
                                                                alt={`Screenshot ${idx + 1}`}
                                                                width={640}
                                                                height={360}
                                                                loading="lazy"
                                                                decoding="async"
                                                                className="object-cover transition-transform duration-300 size-full group-hover:scale-[1.03]"
                                                            />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div
                                id="modal-footer"
                                className="px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/8 bg-black/30 shrink-0 sm:px-6 sm:py-4"
                            >
                                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-col gap-2.5 sm:flex-row">
                                        {safeGithub && (
                                            <a
                                                href={safeGithub}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full min-h-10.5 px-5 py-2 rounded-xl bg-linear-to-r from-brand-light to-brand-dark text-white text-sm font-medium shadow-[0_6px_20px_-4px_rgba(33,150,243,0.45)] transition-all flex items-center justify-center gap-2 no-underline sm:w-auto sm:min-h-10 hover:brightness-110"
                                            >
                                                <i className="fab fa-github" aria-hidden="true" /> View Source Code
                                            </a>
                                        )}
                                        {safeStore && (
                                            <a
                                                href={safeStore}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full min-h-10.5 px-5 py-2 rounded-xl bg-brand-light/15 border border-brand-light/30 text-brand-light text-sm font-medium transition-all flex items-center justify-center gap-2 no-underline sm:w-auto sm:min-h-10 hover:bg-brand-light hover:text-white"
                                            >
                                                <i className="fas fa-store" aria-hidden="true" /> Store
                                            </a>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedProject(null)}
                                        className="w-full min-h-10.5 px-5 py-2 rounded-xl bg-white/6 border border-white/10 text-white text-sm font-medium transition-colors cursor-pointer sm:w-auto sm:min-h-10 hover:bg-white/12"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Global Full-Screen Image Preview Lightbox */}
            {previewMounted &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        id="image-preview-modal"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) closeImagePreview();
                        }}
                        className={`fixed inset-0 z-99999 bg-black/95 flex items-center justify-center p-4 transition-opacity duration-200 will-change-[opacity] ${
                            previewVisible ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                        }`}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Image preview"
                    >
                        <button
                            id="close-preview-modal"
                            type="button"
                            onClick={closeImagePreview}
                            className="absolute top-4 right-4 bg-white/8 text-white rounded-xl flex items-center justify-center transition-colors duration-150 z-10 border border-white/15 shadow-lg cursor-pointer size-11 hover:bg-red-500 hover:border-red-500"
                            aria-label="Close image preview"
                        >
                            <i className="fas fa-times text-lg" aria-hidden="true" />
                        </button>
                        <div className="flex items-center justify-center pointer-events-none size-full">
                            {previewSrc && (
                                <img
                                    id="image-preview-content"
                                    src={previewSrc}
                                    alt="Full screen preview"
                                    width={800}
                                    height={600}
                                    className="max-w-full max-h-full object-contain pointer-events-auto rounded-lg shadow-2xl border border-white/10"
                                />
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </section>
    );
}
