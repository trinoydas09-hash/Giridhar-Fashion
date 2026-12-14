'use client';

import { useEffect, useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';

type Entry = { id: string; name: string; city: string; products: string[]; enabled: boolean; confirmed: boolean };
type Settings = { enabled: boolean; interval: number; duration: number; entries: Entry[] };
const defaults: Settings = { enabled: false, interval: 18, duration: 8, entries: [] };

export function RecentPurchaseToast() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [current, setCurrent] = useState<Entry | null>(null);
  useEffect(() => {
    let active = true;
    const read = async () => {
      try {
        const response = await fetch('/api/public/purchase-notifications', { cache: 'no-store' });
        if (!response.ok) return;
        const next = await response.json() as Settings;
        if (active) setSettings(next);
      } catch { /* Keep the storefront available if notifications are temporarily offline. */ }
    };
    void read();
    const refresh = window.setInterval(read, 15000);
    return () => { active = false; window.clearInterval(refresh); };
  }, []);
  useEffect(() => {
    const eligible = settings.entries.filter((entry) => entry.enabled && entry.confirmed && entry.name.trim() && entry.products.length);
    if (!settings.enabled || !eligible.length) { setCurrent(null); return; }
    let lastId = '';
    let hide: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      const pool = eligible.filter((entry) => entry.id !== lastId);
      const entry = (pool.length ? pool : eligible)[Math.floor(Math.random() * (pool.length || eligible.length))];
      lastId = entry.id;
      setCurrent(entry);
      hide = setTimeout(() => setCurrent(null), Math.max(4, settings.duration) * 1000);
    };
    const initial = setTimeout(show, Math.max(10, settings.interval) * 1000);
    const timer = setInterval(show, Math.max(10, settings.interval) * 1000);
    return () => { clearTimeout(initial); clearInterval(timer); if (hide) clearTimeout(hide); };
  }, [settings]);
  if (!current) return null;
  return <aside className="fixed bottom-5 left-5 z-[80] w-[min(360px,calc(100vw-40px))] rounded-2xl border border-[#d9d4c8] bg-[#fffefa] p-4 text-[#20251f] shadow-[0_18px_55px_rgba(0,0,0,.16)]" role="status" aria-live="polite">
    <button onClick={() => setCurrent(null)} aria-label="Close notification" className="absolute right-3 top-3 rounded-full p-1 text-[#777] hover:bg-[#f1efe9]"><X size={16}/></button>
    <div className="flex items-start gap-3 pr-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e8eee7] text-[#23452f]"><ShoppingBag size={18}/></span>
      <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#667464]">GIRIDHAR FASHION · RECENT ORDER</p><p className="mt-1 text-sm leading-6"><strong>{current.name}</strong> from {current.city} recently bought {current.products.join(' & ')}.</p><p className="mt-2 text-[10px] text-[#85877f]">Shown from a confirmed order</p></div>
    </div>
  </aside>;
}
