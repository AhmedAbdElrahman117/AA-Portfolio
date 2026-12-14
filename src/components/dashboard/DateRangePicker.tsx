'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    addMonths,
    subMonths,
    isSameMonth,
    isSameDay,
    isWithinInterval,
    isBefore,
    isAfter,
    subDays,
    startOfYear,
    differenceInCalendarDays,
} from 'date-fns';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

function getPresets() {
    const today = new Date();
    const lastMonthDate = subMonths(today, 1);
    return [
        { id: 'today', label: 'Today', range: [today, today] },
        { id: '7d', label: 'Last 7 days', range: [subDays(today, 6), today] },
        { id: '30d', label: 'Last 30 days', range: [subDays(today, 29), today] },
        { id: 'this_month', label: 'This month', range: [startOfMonth(today), today] },
        { id: 'last_month', label: 'Last month', range: [startOfMonth(lastMonthDate), endOfMonth(lastMonthDate)] },
        { id: 'this_year', label: 'This year', range: [startOfYear(today), today] },
    ];
}

export default function DateRangePicker({
    startDate,
    endDate,
    filterActive,
    onApply,
    onClear,
}) {
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [visible, setVisible] = useState(false);
    const [draftStart, setDraftStart] = useState(startDate);
    const [draftEnd, setDraftEnd] = useState(endDate);
    const [hoverDate, setHoverDate] = useState(null);
    const [viewDate, setViewDate] = useState(startDate || new Date());
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        let raf1 = 0;
        let raf2 = 0;
        let closeTimer = 0;

        if (open) {
            setMounted(true);
            raf1 = requestAnimationFrame(() => {
                raf2 = requestAnimationFrame(() => {
                    setVisible(true);
                });
            });
        } else {
            setVisible(false);
            closeTimer = window.setTimeout(() => {
                setMounted(false);
            }, 250);
        }

        return () => {
            if (raf1) cancelAnimationFrame(raf1);
            if (raf2) cancelAnimationFrame(raf2);
            if (closeTimer) clearTimeout(closeTimer);
        };
    }, [open]);
    const [validationMsg, setValidationMsg] = useState('');

    const containerRef = useRef(null);
    const presets = useMemo(() => getPresets(), [open]);

    // Track viewport for adaptive Popover (desktop/tablet) vs Bottom Sheet (mobile)
    useEffect(() => {
        const mq = window.matchMedia('(max-width: 639px)');
        const update = () => setIsMobile(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    // Sync draft dates when opening
    useEffect(() => {
        if (open) {
            setDraftStart(startDate);
            setDraftEnd(endDate);
            setViewDate(startDate || new Date());
            setHoverDate(null);
            setValidationMsg('');
        }
    }, [open, startDate, endDate]);

    // Escape key closes picker
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    // Build calendar days for the currently viewed month
    const calendarDays = useMemo(() => {
        const monthStart = startOfMonth(viewDate);
        const monthEnd = endOfMonth(viewDate);
        const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
        const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
        return eachDayOfInterval({ start: gridStart, end: gridEnd });
    }, [viewDate]);

    const today = useMemo(() => new Date(), []);

    const handleDayClick = (day) => {
        setValidationMsg('');
        if (!draftStart || (draftStart && draftEnd)) {
            setDraftStart(day);
            setDraftEnd(null);
        } else {
            if (isBefore(day, draftStart)) {
                setDraftEnd(draftStart);
                setDraftStart(day);
            } else {
                setDraftEnd(day);
            }
        }
    };

    const handlePresetClick = (preset) => {
        const [s, e] = preset.range;
        setDraftStart(s);
        setDraftEnd(e);
        setViewDate(s);
        setValidationMsg('');
    };

    const handleApplyClick = () => {
        if (!draftStart || !draftEnd) {
            setValidationMsg('Select both a start date and an end date.');
            return;
        }
        onApply([draftStart, draftEnd]);
        setOpen(false);
    };

    const handleClearClick = (e) => {
        if (e) e.stopPropagation();
        setDraftStart(null);
        setDraftEnd(null);
        setHoverDate(null);
        setValidationMsg('');
        onClear();
        setOpen(false);
    };

    // Determine effective preview range for highlighting
    const previewStart = useMemo(() => {
        if (!draftStart) return null;
        if (draftEnd) return draftStart;
        if (hoverDate && isBefore(hoverDate, draftStart)) return hoverDate;
        return draftStart;
    }, [draftStart, draftEnd, hoverDate]);

    const previewEnd = useMemo(() => {
        if (!draftStart) return null;
        if (draftEnd) return draftEnd;
        if (hoverDate) return isBefore(hoverDate, draftStart) ? draftStart : hoverDate;
        return null;
    }, [draftStart, draftEnd, hoverDate]);

    const selectedDaysCount =
        draftStart && draftEnd ? differenceInCalendarDays(draftEnd, draftStart) + 1 : null;

    const activePresetId = useMemo(() => {
        if (!draftStart || !draftEnd) return null;
        const match = presets.find(
            (p) => isSameDay(p.range[0], draftStart) && isSameDay(p.range[1], draftEnd)
        );
        return match ? match.id : null;
    }, [presets, draftStart, draftEnd]);

    const currentYear = today.getFullYear();
    const years = useMemo(() => {
        const list = [];
        for (let y = currentYear - 5; y <= currentYear + 1; y++) {
            list.push(y);
        }
        return list;
    }, [currentYear]);

    const triggerLabel =
        startDate && endDate
            ? `${format(startDate, 'MMM d, yyyy')} – ${format(endDate, 'MMM d, yyyy')}`
            : 'Filter by date range';

    const pickerContent = (
        <div className="flex flex-col w-full">
            {/* Top accent hairline */}
            <div className="h-0.5 w-full bg-linear-to-r from-brand-light via-brand-dark to-brand-accent opacity-90 shrink-0" />

            {/* Mobile drag pill + header */}
            {isMobile && (
                <>
                    <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                        <div className="w-10 h-1 rounded-full bg-white/20" />
                    </div>
                    <div className="flex items-center justify-between px-5 pt-2 pb-3 border-b border-white/8">
                        <div className="flex items-center gap-2.5">
                            <div className="rounded-lg bg-brand-light/15 border border-brand-light/30 flex items-center justify-center text-brand-light size-8">
                                <i className="fas fa-calendar-alt text-xs" aria-hidden="true" />
                            </div>
                            <h3 className="text-base font-semibold text-white">Filter Date Range</h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close calendar"
                            className="rounded-lg bg-white/5 border border-white/10 text-text-secondary flex items-center justify-center transition-colors size-8 hover:bg-red-500 hover:border-red-500 hover:text-white"
                        >
                            <i className="fas fa-times text-xs" aria-hidden="true" />
                        </button>
                    </div>
                </>
            )}

            {/* Main body: Presets + Calendar */}
            <div className="dialog-scroll flex flex-col overflow-y-auto sm:flex-row">
                {/* Quick Presets */}
                <div className="sm:w-39 sm:border-r sm:border-b-0 sm:p-3.5 border-b border-white/8 p-3 shrink-0 bg-white/1.5">
                    <div className="hidden text-[11px] font-medium text-text-muted uppercase tracking-wider px-2.5 mb-2 sm:block">
                        Quick Range
                    </div>
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 sm:flex-col sm:pb-0">
                        {presets.map((preset) => {
                            const active = activePresetId === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handlePresetClick(preset)}
                                    className={`calendar-preset-btn whitespace-nowrap text-left px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 shrink-0 ${
                                        active
                                            ? 'calendar-preset-active bg-linear-to-r from-brand-light/25 to-brand-dark/25 text-white border border-brand-light/40 shadow-[0_0_12px_rgba(33,150,243,0.2)]'
                                            : 'text-text-secondary border border-transparent hover:text-white hover:bg-white/6'
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Calendar Panel */}
                <div className="p-4 flex-1 min-w-72.5 sm:p-5 sm:w-80">
                    {/* Month & Year Navigation */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                        <button
                            type="button"
                            onClick={() => setViewDate((d) => subMonths(d, 1))}
                            aria-label="Previous month"
                            className="rounded-lg bg-white/5 border border-white/10 text-white/80 flex items-center justify-center transition-colors shrink-0 size-8 hover:bg-white/12 hover:text-white"
                        >
                            <i className="fas fa-chevron-left text-xs" aria-hidden="true" />
                        </button>

                        <div className="flex items-center gap-1.5">
                            <select
                                aria-label="Select month"
                                value={viewDate.getMonth()}
                                onChange={(e) => {
                                    const next = new Date(viewDate);
                                    next.setMonth(Number(e.target.value));
                                    setViewDate(next);
                                }}
                                className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs font-semibold text-white cursor-pointer hover:bg-white/10 focus:outline-none focus:border-brand-light"
                            >
                                {MONTHS.map((m, idx) => (
                                    <option key={m} value={idx} className="bg-[#12141c] text-white">
                                        {m}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Select year"
                                value={viewDate.getFullYear()}
                                onChange={(e) => {
                                    const next = new Date(viewDate);
                                    next.setFullYear(Number(e.target.value));
                                    setViewDate(next);
                                }}
                                className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs font-semibold text-white cursor-pointer hover:bg-white/10 focus:outline-none focus:border-brand-light"
                            >
                                {years.map((y) => (
                                    <option key={y} value={y} className="bg-[#12141c] text-white">
                                        {y}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setViewDate((d) => addMonths(d, 1))}
                                aria-label="Next month"
                                className="rounded-lg bg-white/5 border border-white/10 text-white/80 flex items-center justify-center transition-colors size-8 hover:bg-white/12 hover:text-white"
                            >
                                <i className="fas fa-chevron-right text-xs" aria-hidden="true" />
                            </button>
                            {!isMobile && (
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close calendar"
                                    className="rounded-lg bg-white/4 border border-white/8 text-text-muted flex items-center justify-center transition-colors size-8 hover:bg-red-500 hover:border-red-500 hover:text-white"
                                >
                                    <i className="fas fa-times text-xs" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Weekday Headers */}
                    <div className="grid grid-cols-7 mb-1.5">
                        {WEEKDAYS.map((day) => (
                            <div
                                key={day}
                                className="text-center text-[11px] font-semibold text-text-muted py-1 select-none"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    {/* Days Grid */}
                    <div
                        className="grid grid-cols-7 gap-y-1"
                        onMouseLeave={() => setHoverDate(null)}
                    >
                        {calendarDays.map((day) => {
                            const inCurrentMonth = isSameMonth(day, viewDate);
                            const isTodayDate = isSameDay(day, today);
                            const isStart = previewStart && isSameDay(day, previewStart);
                            const isEnd = previewEnd && isSameDay(day, previewEnd);
                            const isSingleDay = isStart && isEnd;
                            const isInRange =
                                previewStart &&
                                previewEnd &&
                                !isAfter(previewStart, previewEnd) &&
                                isWithinInterval(day, { start: previewStart, end: previewEnd });

                            let cellBg = '';
                            if (isInRange && !isSingleDay) {
                                if (isStart) cellBg = 'bg-brand-light/20 rounded-l-xl';
                                else if (isEnd) cellBg = 'bg-brand-light/20 rounded-r-xl';
                                else cellBg = 'bg-brand-light/15';
                            }

                            return (
                                <div key={day.toISOString()} className={`flex items-center justify-center ${cellBg}`}>
                                    <button
                                        type="button"
                                        onClick={() => handleDayClick(day)}
                                        onMouseEnter={() => {
                                            if (draftStart && !draftEnd) setHoverDate(day);
                                        }}
                                        aria-label={format(day, 'EEEE, MMMM d, yyyy')}
                                        aria-pressed={Boolean(isStart || isEnd)}
                                        className={`calendar-day-btn rounded-xl text-xs font-medium flex items-center justify-center transition-all duration-150 relative size-10 sm:size-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                                            isStart || isEnd
                                                ? 'calendar-day-selected keep-white bg-linear-to-br from-brand-light to-brand-dark text-white font-semibold shadow-[0_4px_14px_rgba(33,150,243,0.45)] scale-[1.03]'
                                                : isInRange
                                                ? 'text-white hover:bg-brand-light/25'
                                                : inCurrentMonth
                                                ? 'text-white/90 hover:bg-white/8'
                                                : 'calendar-day-outside text-white/25 hover:text-white/50 hover:bg-white/4'
                                        } ${
                                            isTodayDate && !isStart && !isEnd
                                                ? 'ring-1 ring-brand-light/60 text-brand-light font-semibold'
                                                : ''
                                        }`}
                                    >
                                        {format(day, 'd')}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {validationMsg && (
                        <div
                            role="alert"
                            className="mt-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2"
                        >
                            <i className="fas fa-triangle-exclamation text-[11px]" aria-hidden="true" />
                            <span>{validationMsg}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Summary & Actions */}
            <div className="calendar-popover-footer px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/8 bg-black/30 flex flex-col justify-between gap-3 sm:px-5 sm:py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-xs min-w-0">
                    {draftStart ? (
                        <>
                            <span className="text-white/90 font-medium truncate">
                                {format(draftStart, 'MMM d, yyyy')}
                                <span className="text-text-muted mx-1.5">→</span>
                                {draftEnd ? format(draftEnd, 'MMM d, yyyy') : 'Pick end date'}
                            </span>
                            {selectedDaysCount && (
                                <span className="px-2 py-0.5 rounded-full bg-brand-light/15 text-brand-light text-[11px] font-semibold shrink-0">
                                    {selectedDaysCount}d
                                </span>
                            )}
                        </>
                    ) : (
                        <span className="text-text-muted">Click a start and end date</span>
                    )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {(draftStart || draftEnd || filterActive) && (
                        <button
                            type="button"
                            onClick={handleClearClick}
                            className="flex-1 min-h-10 px-3.5 py-1.5 rounded-xl bg-white/6 border border-white/10 text-white/85 text-xs font-medium transition-colors sm:flex-none sm:min-h-9 hover:bg-white/12 hover:text-white"
                        >
                            Clear
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleApplyClick}
                        className="flex-1 min-h-10 px-4 py-1.5 rounded-xl bg-linear-to-r from-brand-light to-brand-dark text-white text-xs font-semibold shadow-[0_6px_18px_-4px_rgba(33,150,243,0.45)] transition-all flex items-center justify-center gap-1.5 sm:flex-none sm:min-h-9 hover:brightness-110"
                    >
                        <i className="fas fa-filter text-[10px]" aria-hidden="true" />
                        Apply Filter
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div ref={containerRef} className="relative inline-flex items-center gap-2 w-full sm:w-auto">
            {/* Trigger Button */}
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-haspopup="dialog"
                className={`dashboard-date-trigger w-full min-h-10.5 px-3.5 py-2 rounded-xl border text-sm font-medium flex items-center justify-between gap-2.5 transition-all duration-200 cursor-pointer sm:w-auto sm:justify-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                    filterActive
                        ? 'dashboard-date-trigger-active bg-brand-light/12 border-brand-light/45 text-white shadow-[0_4px_18px_-4px_rgba(33,150,243,0.3)]'
                        : 'bg-white/4 border-white/12 text-white/90 hover:bg-white/8 hover:border-white/25'
                }`}
            >
                <span className="flex items-center gap-2.5 min-w-0">
                    <span
                        className={`rounded-lg flex items-center justify-center shrink-0 size-7 ${
                            filterActive
                                ? 'bg-brand-light/20 text-brand-light'
                                : 'bg-white/6 text-text-secondary'
                        }`}
                    >
                        <i className="fas fa-calendar-alt text-xs" aria-hidden="true" />
                    </span>
                    <span className="truncate">{triggerLabel}</span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0">
                    {filterActive && (
                        <span
                            className="rounded-full bg-brand-light shadow-[0_0_8px_rgba(33,150,243,0.9)] size-2"
                            aria-hidden="true"
                        />
                    )}
                    <i
                        className={`fas fa-chevron-down text-[11px] text-text-muted transition-transform duration-200 ${
                            open ? 'rotate-180 text-white' : ''
                        }`}
                        aria-hidden="true"
                    />
                </span>
            </button>

            {/* Quick inline Clear button when filter is active */}
            {filterActive && (
                <button
                    type="button"
                    onClick={handleClearClick}
                    aria-label="Clear date filter"
                    title="Clear date filter"
                    className="dashboard-date-clear w-10.5 h-10.5 rounded-xl bg-white/5 border border-white/12 text-text-secondary flex items-center justify-center transition-all shrink-0 cursor-pointer hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                    <i className="fas fa-times text-xs" aria-hidden="true" />
                </button>
            )}

            {/* Desktop / Tablet Popover */}
            {mounted && !isMobile && (
                <div
                    role="dialog"
                    aria-label="Filter visits by date range"
                    className={`calendar-popover-surface absolute right-0 top-[calc(100%+10px)] z-50 rounded-2xl bg-[#0e1015] border border-white/12 shadow-[0_24px_70px_-12px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden origin-top-right transform-gpu will-change-[transform,opacity] transition-[transform,opacity] ${
                        visible
                            ? 'duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 translate-y-0 scale-100'
                            : 'duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] opacity-0 -translate-y-2 scale-95 pointer-events-none'
                    }`}
                >
                    {pickerContent}
                </div>
            )}

            {/* Mobile Bottom Sheet via Portal */}
            {mounted &&
                isMobile &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className={`fixed inset-0 z-100 flex items-end justify-center ${
                            visible ? 'pointer-events-auto' : 'pointer-events-none'
                        }`}
                    >
                        <div
                            className={`fixed inset-0 bg-black/75 will-change-[opacity] transition-opacity ${
                                visible ? 'duration-250 ease-out opacity-100' : 'duration-200 ease-out opacity-0'
                            }`}
                            aria-hidden="true"
                        />
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Filter visits by date range"
                            style={{ contain: 'layout style paint', backfaceVisibility: 'hidden' }}
                            className={`calendar-popover-surface relative z-10 w-full max-h-[92dvh] flex flex-col bg-[#0e1015] border-t border-x border-white/12 rounded-t-[26px] shadow-[0_-16px_48px_rgba(0,0,0,0.85)] overflow-hidden transform-gpu will-change-[transform,opacity] transition-[transform,opacity] ${
                                visible
                                    ? 'duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] translate-y-0 opacity-100'
                                    : 'duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] translate-y-10 opacity-0 pointer-events-none'
                            }`}
                        >
                            {pickerContent}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
