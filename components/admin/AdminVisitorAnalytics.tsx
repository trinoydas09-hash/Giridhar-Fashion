'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Eye, Globe2, Monitor, RefreshCw, Smartphone, Tablet, Users } from 'lucide-react';

type TrendPoint = { date: string; visitors: number; pageViews: number };
type RankedItem = { path: string; views: number };
type SourceItem = { source: string; visitors: number };
type DeviceItem = { device: string; visitors: number };
type LiveSession = { lastPath: string; device: string; source: string; lastSeenAt: string };
type AnalyticsData = {
  liveVisitors: number;
  todayVisitors: number;
  weekVisitors: number;
  monthVisitors: number;
  totalVisitors: number;
  todayPageViews: number;
  weekPageViews: number;
  monthPageViews: number;
  totalPageViews: number;
  dailyTrend: TrendPoint[];
  topPages: RankedItem[];
  trafficSources: SourceItem[];
  devices: DeviceItem[];
  liveSessions: LiveSession[];
  updatedAt: string;
};

function number(value: number) {
  return new Intl.NumberFormat('en-US').format(value || 0);
}

function shortDate(value: string) {
  return new Date(value).toLocaleDateString('en-BD', { day: 'numeric', month: 'short' });
}

function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.floor(seconds / 60)}m ago`;
}

export function AdminVisitorAnalytics({ token }: { token: string }) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch('/api/admin/visitor-analytics', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load visitor analytics.');
      setData(result as AnalyticsData);
      setError('');
      setLastUpdated(new Date().toLocaleTimeString('en-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load visitor analytics.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 10000);
    return () => window.clearInterval(timer);
  }, [load]);

  const maxTrend = useMemo(
    () => Math.max(1, ...(data?.dailyTrend || []).map((item) => item.visitors)),
    [data?.dailyTrend]
  );

  const cards = data ? [
    { label: 'Live Visitors', value: data.liveVisitors, detail: 'Active in the last 90 seconds', icon: Activity, live: true },
    { label: 'Today', value: data.todayVisitors, detail: `${number(data.todayPageViews)} page views`, icon: Users },
    { label: 'This Week', value: data.weekVisitors, detail: `${number(data.weekPageViews)} page views`, icon: Users },
    { label: 'This Month', value: data.monthVisitors, detail: `${number(data.monthPageViews)} page views`, icon: Users },
    { label: 'Total Visitors', value: data.totalVisitors, detail: 'Unique browser IDs recorded', icon: Globe2 },
    { label: 'Total Page Views', value: data.totalPageViews, detail: 'All recorded page views', icon: Eye },
  ] : [];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E4DDD0] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DDD0] pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B99A61]">Store Performance</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#242424]">VISITOR ANALYTICS</h2>
            <p className="text-xs text-[#5A5853] mt-1">Live storefront activity and visitor trends · Bangladesh time</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-[#77736B]">Auto-refresh · 10 sec</span>
            <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 px-3 py-2 border border-[#D8CFC0] text-xs font-semibold uppercase tracking-wider text-[#173D32] disabled:opacity-50">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>

        {error && <div role="alert" className="border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-xs">{error}</div>}

        {!data && loading ? (
          <div className="py-16 text-center text-sm text-[#5A5853]">Loading visitor analytics…</div>
        ) : data ? (
          <>
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="bg-[#FAF9F6] border border-[#E4DDD0] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#5A5853]">{card.label}</p>
                      <Icon className="w-4 h-4 text-[#B99A61]" />
                    </div>
                    <p className="font-serif text-3xl sm:text-4xl text-[#173D32] mt-2 tabular-nums">{number(card.value)}</p>
                    <p className="text-[10px] text-[#77736B] mt-1">{card.detail}</p>
                    {card.live && <span className="inline-flex items-center gap-1.5 mt-2 text-[9px] font-semibold uppercase tracking-wider text-[#18734B]"><span className="w-1.5 h-1.5 rounded-full bg-[#18734B] animate-pulse" /> Live</span>}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
              <div className="xl:col-span-3 border border-[#E4DDD0] p-4 sm:p-5">
                <div className="flex items-center justify-between mb-5">
                  <div><h3 className="font-serif text-lg text-[#242424]">Visitor Trend</h3><p className="text-[10px] text-[#77736B]">Unique visitors per day · Last 7 days</p></div>
                  <span className="text-[10px] uppercase tracking-wider text-[#5A5853]">Visitors</span>
                </div>
                <div className="h-44 flex items-end gap-2 sm:gap-4 border-b border-[#E4DDD0] pb-2">
                  {data.dailyTrend.map((point) => {
                    const height = Math.max(4, (point.visitors / maxTrend) * 100);
                    return (
                      <div key={point.date} className="flex-1 h-full flex flex-col justify-end items-center gap-2 min-w-0">
                        <span className="text-[10px] text-[#5A5853] tabular-nums">{number(point.visitors)}</span>
                        <div className="w-full max-w-12 bg-[#173D32] min-h-1 transition-all" style={{ height: `${height}%` }} />
                        <span className="text-[9px] text-[#77736B] whitespace-nowrap">{shortDate(point.date)}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] text-[#77736B] mt-3">Page views this month: <strong className="text-[#173D32]">{number(data.monthPageViews)}</strong></p>
              </div>

              <div className="xl:col-span-2 border border-[#E4DDD0] p-4 sm:p-5">
                <h3 className="font-serif text-lg text-[#242424]">Live Visitors</h3>
                <p className="text-[10px] text-[#77736B] mb-3">Currently active · Last 90 seconds</p>
                {data.liveSessions.length === 0 ? (
                  <div className="py-9 text-center text-xs text-[#77736B] border border-dashed border-[#D8CFC0]">No active visitors right now</div>
                ) : (
                  <div className="divide-y divide-[#E4DDD0] max-h-52 overflow-y-auto">
                    {data.liveSessions.map((visitor, index) => (
                      <div key={`${visitor.lastSeenAt}-${index}`} className="py-2.5 flex items-center gap-3">
                        <span className="w-7 h-7 flex items-center justify-center bg-[#F5F0E7] text-[#173D32] shrink-0">
                          {visitor.device === 'Mobile' ? <Smartphone className="w-3.5 h-3.5" /> : visitor.device === 'Tablet' ? <Tablet className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#242424] truncate">{visitor.lastPath}</p>
                          <p className="text-[10px] text-[#77736B]">{visitor.device} · {visitor.source}</p>
                        </div>
                        <span className="text-[9px] text-[#77736B] whitespace-nowrap">{timeAgo(visitor.lastSeenAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="border border-[#E4DDD0] p-4 sm:p-5">
                <h3 className="font-serif text-lg text-[#242424] mb-1">Top Pages</h3>
                <p className="text-[10px] text-[#77736B] mb-3">Last 30 days</p>
                {data.topPages.length ? <div className="space-y-3">{data.topPages.map((item) => <div key={item.path}><div className="flex justify-between gap-3 text-xs"><span className="truncate text-[#242424]">{item.path}</span><strong className="text-[#173D32] tabular-nums">{number(item.views)}</strong></div><div className="h-1 bg-[#F1EDE5] mt-1"><div className="h-1 bg-[#B99A61]" style={{ width: `${Math.max(2, (item.views / Math.max(1, data.topPages[0].views)) * 100)}%` }} /></div></div>)}</div> : <p className="text-xs text-[#77736B] py-5">No page views recorded yet.</p>}
              </div>

              <div className="border border-[#E4DDD0] p-4 sm:p-5">
                <h3 className="font-serif text-lg text-[#242424] mb-1">Traffic Sources</h3>
                <p className="text-[10px] text-[#77736B] mb-3">Last 30 days · Unique visitors</p>
                {data.trafficSources.length ? <div className="divide-y divide-[#E4DDD0]">{data.trafficSources.map((item) => <div key={item.source} className="py-2.5 flex items-center justify-between gap-3 text-xs"><span className="text-[#242424] truncate">{item.source}</span><strong className="text-[#173D32] tabular-nums">{number(item.visitors)}</strong></div>)}</div> : <p className="text-xs text-[#77736B] py-5">Traffic source data will appear as visits arrive.</p>}
              </div>

              <div className="border border-[#E4DDD0] p-4 sm:p-5">
                <h3 className="font-serif text-lg text-[#242424] mb-1">Devices</h3>
                <p className="text-[10px] text-[#77736B] mb-3">Last 30 days · Unique visitors</p>
                {data.devices.length ? <div className="divide-y divide-[#E4DDD0]">{data.devices.map((item) => <div key={item.device} className="py-2.5 flex items-center justify-between gap-3 text-xs"><span className="text-[#242424]">{item.device}</span><strong className="text-[#173D32] tabular-nums">{number(item.visitors)}</strong></div>)}</div> : <p className="text-xs text-[#77736B] py-5">Device data will appear as visits arrive.</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#77736B] border-t border-[#E4DDD0] pt-3">
              <span>Updated: {lastUpdated || '—'}</span>
              <span>Visitor IDs are anonymous browser IDs; one person using multiple browsers/devices may count more than once.</span>
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}
