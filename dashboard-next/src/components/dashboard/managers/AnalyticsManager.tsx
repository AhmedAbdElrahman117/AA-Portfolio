'use client';

import { useState, useEffect } from 'react';
import { initSupabase } from '@/lib/supabase/client';
import DateRangePicker from '../DateRangePicker';

export default function AnalyticsManager() {
    const [visits, setVisits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        total: 0, today: 0, week: 0, month: 0,
        byDay: {}, byMonth: {}
    });

    const [dateRange, setDateRange] = useState([null, null]);
    const [startDate, endDate] = dateRange;
    const [filterActive, setFilterActive] = useState(false);
    const [filterTrigger, setFilterTrigger] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 20;

    useEffect(() => {
        let supabaseRef = null;
        let visitorsChannel = null;
        let sessionsChannel = null;
        let cancelled = false;

        const startOfLocalDayIso = (d) =>
            new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
        const endOfLocalDayIso = (d) =>
            new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();

        const rangeStartIso = filterActive && startDate && endDate ? startOfLocalDayIso(startDate) : null;
        const rangeEndIso = filterActive && startDate && endDate ? endOfLocalDayIso(endDate) : null;

        const matchesDateRange = (timestamp) => {
            if (!rangeStartIso || !rangeEndIso) return true;
            if (!timestamp) return false;
            const ts = new Date(timestamp).getTime();
            return ts >= new Date(rangeStartIso).getTime() && ts <= new Date(rangeEndIso).getTime();
        };

        const subscribeToVisits = async () => {
            setLoading(true);
            const supabase = await initSupabase();
            if (!supabase || cancelled) return;
            supabaseRef = supabase;

            const durationMap = {};

            const normalizeVisit = (row) => ({
                ...row,
                deviceType: row.device_type || row.deviceType,
                userAgent: row.user_agent || row.userAgent,
                duration: Math.max(durationMap[row.id] || 0, row.duration || 0),
            });

            try {
                // 1. Fetch initial session_updates + visitors in parallel (bounded to prevent OOM)
                let visitorsQuery = supabase
                    .from('visitors')
                    .select('*')
                    .order('timestamp', { ascending: false })
                    .limit(2000);

                if (rangeStartIso && rangeEndIso) {
                    visitorsQuery = visitorsQuery
                        .gte('timestamp', rangeStartIso)
                        .lte('timestamp', rangeEndIso);
                }

                const [updatesRes, visitsRes] = await Promise.all([
                    supabase
                        .from('session_updates')
                        .select('visitor_id, duration')
                        .order('timestamp', { ascending: false })
                        .limit(5000),
                    visitorsQuery,
                ]);

                if (cancelled) return;

                if (updatesRes.error) {
                    console.error('Error loading session updates:', updatesRes.error);
                } else if (Array.isArray(updatesRes.data)) {
                    updatesRes.data.forEach((row) => {
                        if (row.visitor_id) {
                            const existing = durationMap[row.visitor_id] || 0;
                            durationMap[row.visitor_id] = Math.max(existing, row.duration || 0);
                        }
                    });
                }

                if (visitsRes.error) {
                    console.error('Error loading visitors:', visitsRes.error);
                } else if (Array.isArray(visitsRes.data)) {
                    setVisits(visitsRes.data.map(normalizeVisit));
                }
            } catch (error) {
                console.error('Error initializing analytics streams:', error);
            } finally {
                if (!cancelled) setLoading(false);
            }

            if (cancelled) return;

            // 2. Real-time stream for session_updates
            sessionsChannel = supabase
                .channel(`analytics-sessions-${filterTrigger}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'session_updates' },
                    (payload) => {
                        const row = payload.new;
                        if (!row || !row.visitor_id) return;
                        const existing = durationMap[row.visitor_id] || 0;
                        const nextDuration = Math.max(existing, row.duration || 0);
                        durationMap[row.visitor_id] = nextDuration;

                        setVisits((prevVisits) =>
                            prevVisits.map((visit) =>
                                visit.id === row.visitor_id
                                    ? { ...visit, duration: Math.max(visit.duration || 0, nextDuration) }
                                    : visit
                            )
                        );
                    }
                )
                .subscribe();

            // 3. Real-time stream for visitors
            visitorsChannel = supabase
                .channel(`analytics-visitors-${filterTrigger}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'visitors' },
                    (payload) => {
                        if (payload.eventType === 'INSERT' && payload.new) {
                            if (!matchesDateRange(payload.new.timestamp)) return;
                            const nextRow = normalizeVisit(payload.new);
                            setVisits((prevVisits) => {
                                if (prevVisits.some((v) => v.id === nextRow.id)) return prevVisits;
                                return [nextRow, ...prevVisits].sort(
                                    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
                                );
                            });
                        } else if (payload.eventType === 'UPDATE' && payload.new) {
                            const updatedRow = normalizeVisit(payload.new);
                            setVisits((prevVisits) => {
                                const inRange = matchesDateRange(updatedRow.timestamp);
                                const exists = prevVisits.some((v) => v.id === updatedRow.id);
                                if (!inRange) {
                                    return prevVisits.filter((v) => v.id !== updatedRow.id);
                                }
                                if (exists) {
                                    return prevVisits.map((v) => (v.id === updatedRow.id ? updatedRow : v));
                                }
                                return [updatedRow, ...prevVisits].sort(
                                    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
                                );
                            });
                        } else if (payload.eventType === 'DELETE' && payload.old) {
                            setVisits((prevVisits) => prevVisits.filter((v) => v.id !== payload.old.id));
                        }
                    }
                )
                .subscribe();
        };

        subscribeToVisits();

        return () => {
            cancelled = true;
            if (supabaseRef) {
                if (sessionsChannel) supabaseRef.removeChannel(sessionsChannel);
                if (visitorsChannel) supabaseRef.removeChannel(visitorsChannel);
            }
        };
    }, [filterTrigger]);

    // Calculate stats whenever visits change
    useEffect(() => {
        if (visits.length === 0) {
            setStats({
                total: 0, today: 0, week: 0, month: 0,
                byDay: {}, byMonth: {}
            });
            return;
        }

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        const newStats = {
            total: visits.length,
            today: 0, week: 0, month: 0,
            byDay: {}, byMonth: {}
        };

        const toLocalYMD = (d) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        // Initialize last 7 days (in local timezone)
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
            newStats.byDay[toLocalYMD(date)] = 0;
        }

        // Initialize all months of current year
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        months.forEach(month => newStats.byMonth[month] = 0);

        visits.forEach(visit => {
            if (!visit.timestamp) return;
            const visitDate = new Date(visit.timestamp);
            const visitDay = new Date(visitDate.getFullYear(), visitDate.getMonth(), visitDate.getDate());

            if (visitDay.getTime() === today.getTime()) newStats.today++;
            if (visitDay >= weekAgo) newStats.week++;
            if (visitDay >= monthStart) newStats.month++;

            // By day (local timezone key)
            const dayKey = toLocalYMD(visitDate);
            if (Object.prototype.hasOwnProperty.call(newStats.byDay, dayKey)) {
                newStats.byDay[dayKey]++;
            }

            // By month
            if (visitDate.getFullYear() === now.getFullYear()) {
                const monthKey = months[visitDate.getMonth()];
                newStats.byMonth[monthKey]++;
            }
        });

        setStats(newStats);
    }, [visits]);

    // Reset pagination to page 1 when data changes
    useEffect(() => {
        setCurrentPage(1);
    }, [visits.length]);

    const getBrowserIcon = (browser) => {
        const icons = {
            'Chrome': 'fab fa-chrome text-green-400',
            'Firefox': 'fab fa-firefox-browser text-orange-500',
            'Safari': 'fab fa-safari text-blue-400',
            'Edge': 'fab fa-edge text-blue-500',
            'Opera': 'fab fa-opera text-red-500',
            'IE': 'fab fa-internet-explorer text-blue-300'
        };
        return icons[browser] || 'fas fa-globe text-text-muted';
    };

    const formatDuration = (seconds) => {
        if (!seconds || seconds === 0) return '-';
        if (seconds < 60) return `${seconds} s`;
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        if (mins < 60) return secs > 0 ? `${mins}m ${secs} s` : `${mins} m`;
        const hours = Math.floor(mins / 60);
        const remainingMins = mins % 60;
        return remainingMins > 0 ? `${hours}h ${remainingMins} m` : `${hours} h`;
    };

    const renderChart = (data: Record<string, number>, formatLabel: (key: string, idx: number) => string) => {
        const values = Object.values(data);
        const maxValue = Math.max(...values, 1);

        return Object.entries(data).map(([key, count], idx) => {
            const height = Math.max((count / maxValue) * 100, 2);
            return (
                <div key={idx} className="group flex-1 bg-linear-to-t from-brand-light to-brand-dark rounded-t-sm relative transition-all duration-300 origin-bottom cursor-pointer hover:opacity-80 hover:scale-y-105" style={{ height: `${height}% ` }}>
                    <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] text-text-secondary whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100">{count}</span>
                    <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-text-muted whitespace-nowrap">{formatLabel(key, idx)}</span>
                </div>
            );
        });
    };

    if (loading) {
        return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading Analytics...</div>;
    }

    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const totalPages = Math.ceil(visits.length / ITEMS_PER_PAGE) || 1;
    const paginatedVisits = visits.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    return (
        <div className="flex flex-col gap-6 w-full animate-fadeIn">
            <div className="flex flex-col justify-between items-start gap-4 mb-2 md:flex-row md:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Visitor Analytics</h3>

                {/* Date Filter Controls */}
                <div className="w-full flex items-center justify-end md:w-auto">
                    <DateRangePicker
                        startDate={startDate}
                        endDate={endDate}
                        filterActive={filterActive}
                        onApply={([newStart, newEnd]) => {
                            setDateRange([newStart, newEnd]);
                            setFilterActive(true);
                            setFilterTrigger(prev => prev + 1);
                        }}
                        onClear={() => {
                            setDateRange([null, null]);
                            setFilterActive(false);
                            setFilterTrigger(prev => prev + 1);
                        }}
                    />
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
                <div className="dashboard-stat-card bg-black/20 border border-white/10 rounded-2xl p-5 flex items-center gap-5 transition-all duration-300 sm:p-6 hover:-translate-y-1 hover:shadow-lg">
                    <div className="rounded-xl relative flex items-center justify-center overflow-hidden shrink-0 shadow-[0_4px_15px_rgba(33,150,243,0.3)] bg-linear-to-br from-[#1a2980] to-[#26d0ce] size-14">
                        <i className="fas fa-eye text-2xl text-white relative z-10"></i>
                    </div>
                    <div>
                        <span className="block text-[28px] font-bold text-white mb-1 tracking-tight leading-none">{stats.total.toLocaleString()}</span>
                        <span className="text-[13px] text-text-muted font-medium uppercase tracking-wider">Total Visits</span>
                    </div>
                </div>
                <div className="dashboard-stat-card bg-black/20 border border-white/10 rounded-2xl p-5 flex items-center gap-5 transition-all duration-300 sm:p-6 hover:-translate-y-1 hover:shadow-lg">
                    <div className="rounded-xl relative flex items-center justify-center overflow-hidden shrink-0 shadow-[0_4px_15px_rgba(33,150,243,0.3)] bg-linear-to-br from-[#1a2980] to-[#26d0ce] size-14">
                        <i className="fas fa-calendar-day text-2xl text-white relative z-10"></i>
                    </div>
                    <div>
                        <span className="block text-[28px] font-bold text-white mb-1 tracking-tight leading-none">{stats.today.toLocaleString()}</span>
                        <span className="text-[13px] text-text-muted font-medium uppercase tracking-wider">Today</span>
                    </div>
                </div>
                <div className="dashboard-stat-card bg-black/20 border border-white/10 rounded-2xl p-5 flex items-center gap-5 transition-all duration-300 sm:p-6 hover:-translate-y-1 hover:shadow-lg">
                    <div className="rounded-xl relative flex items-center justify-center overflow-hidden shrink-0 shadow-[0_4px_15px_rgba(33,150,243,0.3)] bg-linear-to-br from-[#1a2980] to-[#26d0ce] size-14">
                        <i className="fas fa-calendar-week text-2xl text-white relative z-10"></i>
                    </div>
                    <div>
                        <span className="block text-[28px] font-bold text-white mb-1 tracking-tight leading-none">{stats.week.toLocaleString()}</span>
                        <span className="text-[13px] text-text-muted font-medium uppercase tracking-wider">This Week</span>
                    </div>
                </div>
                <div className="dashboard-stat-card bg-black/20 border border-white/10 rounded-2xl p-5 flex items-center gap-5 transition-all duration-300 sm:p-6 hover:-translate-y-1 hover:shadow-lg">
                    <div className="rounded-xl relative flex items-center justify-center overflow-hidden shrink-0 shadow-[0_4px_15px_rgba(33,150,243,0.3)] bg-linear-to-br from-[#1a2980] to-[#26d0ce] size-14">
                        <i className="fas fa-calendar-alt text-2xl text-white relative z-10"></i>
                    </div>
                    <div>
                        <span className="block text-[28px] font-bold text-white mb-1 tracking-tight leading-none">{stats.month.toLocaleString()}</span>
                        <span className="text-[13px] text-text-muted font-medium uppercase tracking-wider">This Month</span>
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 gap-6 w-full max-w-full overflow-hidden lg:grid-cols-2">
                <div className="bg-black/20 border border-white/10 rounded-2xl p-6 shadow-xl">
                    <h3 className="text-[18px] font-bold text-transparent bg-clip-text bg-linear-to-r from-brand-light to-brand-dark mb-4 drop-shadow-sm">Visits by Day (Last 7 Days)</h3>
                    <div className="h-50 flex items-end gap-2 py-8 overflow-visible px-2 border-b border-l border-white/10 ml-4 relative">
                        {renderChart(stats.byDay, (key) => {
                            return daysOfWeek[new Date(key + 'T12:00:00').getDay()] || key.split('-').pop();
                        })}
                    </div>
                </div>
                <div className="bg-black/20 border border-white/10 rounded-2xl p-6 shadow-xl">
                    <h3 className="text-[18px] font-bold text-transparent bg-clip-text bg-linear-to-r from-brand-light to-brand-dark mb-4 drop-shadow-sm">Visits by Month (This Year)</h3>
                    <div className="h-50 flex items-end gap-2 py-8 overflow-visible px-2 border-b border-l border-white/10 ml-4 relative">
                        {renderChart(stats.byMonth, (key) => key)}
                    </div>
                </div>
            </div>

            {/* Recent Visits Table */}
            <div className="bg-black/20 border border-white/10 rounded-2xl p-4 shadow-xl w-full max-w-full overflow-hidden sm:p-6">
                <h3 className="text-[18px] font-bold text-transparent bg-clip-text bg-linear-to-r from-brand-light to-brand-dark mb-5 drop-shadow-sm">Recent Visitors</h3>
                <div className="overflow-x-auto w-full pb-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                    <table className="w-full min-w-225 border-collapse">
                        <thead>
                            <tr className="border-b border-white/10">
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">Date & Time</th>
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">Duration</th>
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">Browser</th>
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">IP Address</th>
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">Location</th>
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">ISP / Org</th>
                                <th className="py-3 px-4 text-left text-[13px] font-semibold text-text-secondary uppercase tracking-[0.5px]">Referrer</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedVisits.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-6 text-center text-text-muted border-b border-white/10">No visits recorded yet</td>
                                </tr>
                            ) : (
                                paginatedVisits.map((visit) => {
                                    const date = new Date(visit.timestamp);
                                    const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
                                    const referrer = !visit.referrer || visit.referrer === 'Direct' ? 'Direct' :
                                        visit.referrer.length > 30 ? visit.referrer.substring(0, 30) + '...' :
                                            visit.referrer;
                                    const browser = visit.browser || 'Unknown';
                                    const ip = visit.ip || 'Unknown';
                                    const location = visit.city && visit.country && visit.city !== 'Unknown'
                                        ? `${visit.city}, ${visit.country} `
                                        : visit.country || 'Unknown';
                                    const orgRaw = visit.org || visit.isp || 'Unknown';
                                    const ispOrg = (visit.isp && visit.isp !== 'Unknown')
                                        ? (visit.org && visit.org !== visit.isp ? `${visit.isp} (${visit.org})` : visit.isp)
                                        : orgRaw;
                                    const shortIsp = ispOrg.length > 25 ? ispOrg.substring(0, 25) + '...' : ispOrg;
                                    const duration = formatDuration(visit.duration || 0);

                                    return (
                                        <tr key={visit.id} className="group border-b border-white/5 transition-colors hover:bg-white/5">
                                            <td className="py-3 px-4 text-[14px] text-white whitespace-nowrap">{formattedDate}</td>
                                            <td className="py-3 px-4 text-[14px] text-white whitespace-nowrap"><i className="fas fa-clock text-text-muted mr-1.5 transition-colors group-hover:text-brand-light"></i> {duration}</td>
                                            <td className="py-3 px-4 text-[14px] text-white whitespace-nowrap"><i className={`${getBrowserIcon(browser)} mr-1.5`}></i> {browser}</td>
                                            <td className="py-3 px-4 text-[14px] text-white"><code className="bg-black/30 px-2 py-0.5 rounded text-[13px] tracking-wider font-mono text-brand-light/90 border border-white/5">{ip}</code></td>
                                            <td className="py-3 px-4 text-[14px] text-white whitespace-nowrap"><i className="fas fa-map-marker-alt text-red-400 mr-1.5"></i> {location}</td>
                                            <td className="py-3 px-4 text-[14px] text-white whitespace-nowrap"><i className="fas fa-building text-blue-300 mr-1.5"></i> {shortIsp}</td>
                                            <td className="py-3 px-4 text-[14px] text-white truncate max-w-50" title={visit.referrer}>{referrer}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex flex-col justify-between items-center mt-6 pt-4 border-t border-white/10 px-2 gap-4 sm:flex-row">
                        <span className="text-[13px] text-text-muted">
                            Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, visits.length)} of {visits.length} entries
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="dashboard-secondary-btn px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white text-[13px] font-medium transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10"
                            >
                                <i className="fas fa-chevron-left mr-1.5"></i> Previous
                            </button>
                            <div className="flex items-center justify-center min-w-7.5 h-7.5 rounded bg-brand-light/20 text-brand-light font-bold text-[13px]">
                                {currentPage}
                            </div>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="dashboard-secondary-btn px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white text-[13px] font-medium transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10"
                            >
                                Next <i className="fas fa-chevron-right ml-1.5"></i>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
