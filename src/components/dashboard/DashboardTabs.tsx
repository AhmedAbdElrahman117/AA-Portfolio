'use client';

import { useLayoutEffect, useRef, useState } from 'react';

export function useTabTransition(tabs, activeTab) {
    const prevTabRef = useRef(activeTab);
    const directionRef = useRef('none');

    if (prevTabRef.current !== activeTab) {
        const prevIndex = tabs.findIndex((t) => t.id === prevTabRef.current);
        const nextIndex = tabs.findIndex((t) => t.id === activeTab);
        directionRef.current = nextIndex >= prevIndex ? 'right' : 'left';
        prevTabRef.current = activeTab;
    }

    if (directionRef.current === 'right') return 'animate-tabInRight';
    if (directionRef.current === 'left') return 'animate-tabInLeft';
    return '';
}

export default function DashboardTabs({ tabs, activeTab, onChange, className = '' }) {
    const containerRef = useRef(null);
    const buttonRefs = useRef({});
    const hasMeasuredRef = useRef(false);
    const [indicator, setIndicator] = useState({
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        ready: false,
        animate: false,
    });

    useLayoutEffect(() => {
        const updateIndicator = (shouldAnimate) => {
            const btn = buttonRefs.current[activeTab];
            if (!btn) return;
            setIndicator({
                left: btn.offsetLeft,
                top: btn.offsetTop,
                width: btn.offsetWidth,
                height: btn.offsetHeight,
                ready: true,
                animate: shouldAnimate,
            });
        };

        updateIndicator(hasMeasuredRef.current);
        hasMeasuredRef.current = true;

        const container = containerRef.current;
        if (!container || typeof ResizeObserver === 'undefined') return;

        const observer = new ResizeObserver(() => {
            updateIndicator(false);
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [activeTab, tabs]);

    return (
        <div
            ref={containerRef}
            role="tablist"
            className={`relative flex gap-2.5 bg-white/5 p-2.5 rounded-xl border border-white/10 ${className}`}
        >
            {indicator.ready && (
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-linear-to-br from-brand-light to-brand-dark shadow-[0_4px_15px_rgba(33,150,243,0.3)] ${
                        indicator.animate
                            ? 'transition-[transform,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                            : ''
                    }`}
                    style={{
                        width: `${indicator.width}px`,
                        height: `${indicator.height}px`,
                        transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
                    }}
                />
            )}

            {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        ref={(el) => {
                            buttonRefs.current[tab.id] = el;
                        }}
                        onClick={() => onChange(tab.id)}
                        className={`relative z-10 flex-1 min-w-30 flex justify-center items-center gap-2 py-3.5 px-4 rounded-lg text-[14px] font-medium transition-colors duration-200 sm:px-7 cursor-pointer ${
                            isActive
                                ? 'text-white keep-white'
                                : 'bg-transparent text-text-secondary hover:bg-white/5 hover:text-white'
                        }`}
                    >
                        {tab.icon && <i className={tab.icon} aria-hidden="true"></i>}
                        <span>{tab.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
