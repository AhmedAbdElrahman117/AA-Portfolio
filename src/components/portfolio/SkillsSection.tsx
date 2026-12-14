'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import SectionHeader from '@/components/common/SectionHeader';
import { optimizeImageUrl } from '@/lib/imageOptimizer';
import { sanitizeSafeUrl, sanitizeHexColor } from '@/lib/security';
import type { TechSkill, SoftSkill, LangSkill } from '@/types/portfolio';

interface SkillsSectionProps {
    techSkills: TechSkill[];
    softSkills: SoftSkill[];
    langSkills: LangSkill[];
}

export default function SkillsSection({ techSkills, softSkills, langSkills }: SkillsSectionProps) {
    const sectionRef = useRef<HTMLElement | null>(null);
    const [inView, setInView] = useState(false);
    const [revealed, setRevealed] = useState(false);

    useEffect(() => {
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setInView(true);
            setRevealed(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    setInView(entry.isIntersecting);
                    if (entry.isIntersecting) {
                        setRevealed(true);
                    }
                });
            },
            { threshold: 0.05 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const handleTechMouseMove = (e: MouseEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty('--mouse-x', `${x}%`);
        el.style.setProperty('--mouse-y', `${y}%`);
    };

    return (
        <section
            ref={sectionRef}
            id="skills"
            className={`py-section relative bg-linear-to-b from-black/30 to-transparent overflow-hidden ${
                inView ? 'in-view' : ''
            }`}
            style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 1200px' }}
        >
            <div className="max-w-container mx-auto px-lg">
                <SectionHeader title="My Skills" />

                {/* Tech Stack */}
                <div className="skills-subsection">
                    <h3 className="subsection-title">Tech Stack</h3>
                    <div className="tech-stack" id="tech-stack-container">
                        {techSkills.map((tech, index) => {
                            const imgSrc = sanitizeSafeUrl(optimizeImageUrl(tech.image, { width: 120 }));
                            return (
                                <div
                                    key={tech.id ?? `${tech.name}_${index}`}
                                    className={`tech-card animate-on-scroll ${revealed ? 'visible' : ''}`}
                                    style={{ transitionDelay: `${index * 0.03}s` }}
                                    data-name={tech.name}
                                    onMouseMove={handleTechMouseMove}
                                >
                                    {imgSrc && (
                                        <img
                                            src={imgSrc}
                                            alt={tech.name}
                                            width={50}
                                            height={50}
                                            loading="lazy"
                                            decoding="async"
                                            crossOrigin="anonymous"
                                            onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                            }}
                                        />
                                    )}
                                    <span>{tech.name}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Soft Skills */}
                <div className="skills-subsection">
                    <h3 className="subsection-title">Soft Skills</h3>
                    <div className="soft-skills" id="soft-skills-container">
                        {softSkills.map((skill, index) => {
                            const pct = Math.min(100, Math.max(0, Number(skill.percentage) || 0));
                            const color = sanitizeHexColor(skill.color, '#2196F3');
                            return (
                                <div
                                    key={skill.id ?? `${skill.name}_${index}`}
                                    className={`skill-bar animate-on-scroll ${revealed ? 'visible' : ''}`}
                                    style={{ transitionDelay: `${index * 0.05}s` }}
                                >
                                    <div className="skill-info">
                                        <span>{skill.name}</span>
                                        <span>{pct}%</span>
                                    </div>
                                    <div className="progress-bar">
                                        <div
                                            className="progress"
                                            data-progress={pct}
                                            style={
                                                {
                                                    '--progress-color': color,
                                                    width: revealed ? `${pct}%` : '0%',
                                                    transitionDelay: `${100 + index * 140}ms`,
                                                } as CSSProperties
                                            }
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Languages */}
                <div className="skills-subsection">
                    <h3 className="subsection-title">Languages</h3>
                    <div className="language-skills" id="lang-skills-container">
                        {langSkills.map((skill, index) => {
                            const pct = Math.min(100, Math.max(0, Number(skill.percentage) || 0));
                            const color = sanitizeHexColor(skill.color, '#9C27B0');
                            return (
                                <div
                                    key={skill.id ?? `${skill.name}_${index}`}
                                    className={`language-card animate-on-scroll ${revealed ? 'visible' : ''}`}
                                    style={{ transitionDelay: `${index * 0.1}s` }}
                                >
                                    <div
                                        className="circular-progress"
                                        data-progress={pct}
                                        style={
                                            {
                                                '--progress-color': color,
                                                '--progress': revealed ? pct : 0,
                                            } as CSSProperties
                                        }
                                    >
                                        <div className="progress-value">{pct}%</div>
                                    </div>
                                    <span className="language-name">{skill.name}</span>
                                    <span className="language-level">{skill.level}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
