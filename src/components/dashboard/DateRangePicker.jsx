import React, { useState, useEffect, useRef, useMemo } from 'react';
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
    const [draftStart, setDraftStart] = useState(startDate);
    const [draftEnd, setDraftEnd] = useState(endDate);
    const [hoverDate, setHoverDate] = useState(null);
    const [viewDate, setViewDate] = useState(startDate || new Date());
    const [isMobile, setIsMobile] = useState(false);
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
            <div className="h-[2px] w-full bg-gradient-to-r from-brand-light via-brand-dark to-brand-accent opacity-90 shrink-0" />

            {/* Mobile drag pill + header */}
            {isMobile && (
                <>
                    <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                        <div className="w-10 h-1 rounded-full bg-white/20" />
                    </div>
                    <div className="flex items-center justify-between px-5 pt-2 pb-3 border-b border-white/[0.08]">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-brand-light/15 border border-brand-light/30 flex items-center justify-center text-brand-light">
                                <i className="fas fa-calendar-alt text-xs" aria-hidden="true" />
                            </div>
                            <h3 className="text-base font-semibold text-white">Filter Date Range</h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close calendar"
                            className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-red-500 border border-white/10 hover:border-red-500 text-text-secondary hover:text-white flex items-center justify-center transition-colors"
                        >
                            <i className="fas fa-times text-xs" aria-hidden="true" />
                        </button>
                    </div>
                </>
            )}

            {/* Main body: Presets + Calendar */}
            <div className="flex flex-col sm:flex-row overflow-y-auto dialog-scroll">
                {/* Quick Presets */}
                <div className="sm:w-[156px] sm:border-r border-b sm:border-b-0 border-white/[0.08] p-3 sm:p-3.5 shrink-0 bg-white/[0.015]">
                    <div className="hidden sm:block text-[11px] font-medium text-text-muted uppercase tracking-wider px-2.5 mb-2">
                        Quick Range
                    </div>
                    <div className="flex sm:flex-col gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
                        {presets.map((preset) => {
                            const active = activePresetId === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handlePresetClick(preset)}
                                    className={`calendar-preset-btn whitespace-nowrap text-left px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 shrink-0 ${
                                        active
                                            ? 'calendar-preset-active bg-gradient-to-r from-brand-light/25 to-brand-dark/25 text-white border border-brand-light/40 shadow-[0_0_12px_rgba(33,150,243,0.2)]'
                                            : 'text-text-secondary hover:text-white hover:bg-white/[0.06] border border-transparent'
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Calendar Panel */}
                <div className="p-4 sm:p-5 flex-1 min-w-[290px] sm:w-[320px]">
                    {/* Month & Year Navigation */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                        <button
                            type="button"
                            onClick={() => setViewDate((d) => subMonths(d, 1))}
                            aria-label="Previous month"
                            className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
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
                                className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 rounded-lg px-2 py-1 text-xs font-semibold text-white focus:outline-none focus:border-brand-light cursor-pointer"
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
                                className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 rounded-lg px-2 py-1 text-xs font-semibold text-white focus:outline-none focus:border-brand-light cursor-pointer"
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
                                className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition-colors"
                            >
                                <i className="fas fa-chevron-right text-xs" aria-hidden="true" />
                            </button>
                            {!isMobile && (
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close calendar"
                                    className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-red-500 border border-white/[0.08] hover:border-red-500 text-text-muted hover:text-white flex items-center justify-center transition-colors"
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
                                        className={`calendar-day-btn w-10 h-10 sm:w-9 sm:h-9 rounded-xl text-xs font-medium flex items-center justify-center transition-all duration-150 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                                            isStart || isEnd
                                                ? 'calendar-day-selected keep-white bg-gradient-to-br from-brand-light to-brand-dark text-white font-semibold shadow-[0_4px_14px_rgba(33,150,243,0.45)] scale-[1.03]'
                                                : isInRange
                                                ? 'text-white hover:bg-brand-light/25'
                                                : inCurrentMonth
                                                ? 'text-white/90 hover:bg-white/[0.08]'
                                                : 'calendar-day-outside text-white/25 hover:text-white/50 hover:bg-white/[0.04]'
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
            <div className="calendar-popover-footer px-4 sm:px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-3.5 border-t border-white/[0.08] bg-black/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                            className="flex-1 sm:flex-none min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white/85 hover:text-white text-xs font-medium transition-colors"
                        >
                            Clear
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleApplyClick}
                        className="flex-1 sm:flex-none min-h-[40px] sm:min-h-[36px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-brand-light to-brand-dark hover:brightness-110 text-white text-xs font-semibold shadow-[0_6px_18px_-4px_rgba(33,150,243,0.45)] transition-all flex items-center justify-center gap-1.5"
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
                className={`w-full sm:w-auto min-h-[42px] px-3.5 py-2 rounded-xl border text-sm font-medium flex items-center justify-between sm:justify-start gap-2.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                    filterActive
                        ? 'bg-brand-light/12 border-brand-light/45 text-white shadow-[0_4px_18px_-4px_rgba(33,150,243,0.3)]'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/12 hover:border-white/25 text-white/90'
                }`}
            >
                <span className="flex items-center gap-2.5 min-w-0">
                    <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            filterActive
                                ? 'bg-brand-light/20 text-brand-light'
                                : 'bg-white/[0.06] text-text-secondary'
                        }`}
                    >
                        <i className="fas fa-calendar-alt text-xs" aria-hidden="true" />
                    </span>
                    <span className="truncate">{triggerLabel}</span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0">
                    {filterActive && (
                        <span
                            className="w-2 h-2 rounded-full bg-brand-light shadow-[0_0_8px_rgba(33,150,243,0.9)]"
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
                    className="w-[42px] h-[42px] rounded-xl bg-white/[0.05] hover:bg-red-500/20 border border-white/12 hover:border-red-500/40 text-text-secondary hover:text-red-400 flex items-center justify-center transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                    <i className="fas fa-times text-xs" aria-hidden="true" />
                </button>
            )}

            {/* Desktop / Tablet Popover */}
            {open && !isMobile && (
                <div
                    role="dialog"
                    aria-label="Filter visits by date range"
                    className="calendar-popover-surface absolute right-0 top-[calc(100%+10px)] z-50 rounded-2xl bg-[#0e1015] border border-white/12 shadow-[0_24px_70px_-12px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden transform-gpu will-change-[transform,opacity] animate-toastIn"
                >
                    {pickerContent}
                </div>
            )}

            {/* Mobile Bottom Sheet via Portal */}
            {open &&
                isMobile &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[100] flex items-end justify-center">
                        <div
                            className="fixed inset-0 bg-black/80"
                            aria-hidden="true"
                        />
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Filter visits by date range"
                            className="calendar-popover-surface relative z-10 w-full max-h-[92dvh] flex flex-col bg-[#0e1015] border-t border-x border-white/12 rounded-t-[26px] shadow-[0_-20px_60px_rgba(0,0,0,0.9)] overflow-hidden transform-gpu will-change-[transform,opacity] animate-slideUp"
                        >
                            {pickerContent}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
