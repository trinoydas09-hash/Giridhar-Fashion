'use client';

import { useEffect, useState } from 'react';
import {
  popupNotificationDefaults,
  popupNotificationStorageKey,
  type PopupNotificationConfig,
} from '@/components/storefront/PopupNotifications';

export function AdminPopupNotificationManager() {
  const [config, setConfig] = useState<PopupNotificationConfig>(popupNotificationDefaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const value = localStorage.getItem(popupNotificationStorageKey);
      if (value) setConfig({ ...popupNotificationDefaults, ...JSON.parse(value) });
    } catch {
      setConfig(popupNotificationDefaults);
    }
  }, []);

  const update = (patch: Partial<PopupNotificationConfig>) => {
    setConfig((current) => ({ ...current, ...patch }));
    setSaved(false);
  };

  const save = () => {
    localStorage.setItem(popupNotificationStorageKey, JSON.stringify(config));
    setSaved(true);
  };

  const toggle = (label: string, checked: boolean, onChange: (value: boolean) => void, disabled = false) => (
    <label className={`flex items-center justify-between gap-4 border-b border-[#E9E2D7] py-3 text-sm ${disabled ? 'opacity-60' : ''}`}>
      <span>{label}</span>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-[#173D32]" />
    </label>
  );

  return (
    <section className="max-w-3xl space-y-6">
      <div className="border border-[#E4DDD0] bg-white p-5">
        <h2 className="font-serif text-xl font-semibold text-[#173D32]">Storefront popup controls</h2>
        <p className="mt-1 text-xs text-[#6D685F]">Preview-only settings stored in this browser. This does not update the live database or other visitors’ devices.</p>
        <div className="mt-4">
          {toggle('Enable popup system', config.enabled, (value) => update({ enabled: value }))}
          {toggle('Promotional Activity label', config.promotionalActivity, (value) => update({ promotionalActivity: value }))}
          {toggle('Show promotional offer', config.promoEnabled, (value) => update({ promoEnabled: value }))}
          {toggle('Real purchase notifications', config.realPurchases, (value) => update({ realPurchases: value }), true)}
          <p className="py-3 text-xs text-[#8B4D24]">Real purchase alerts are unavailable until a secure server endpoint filters confirmed/completed orders and protects customer information. Pending WhatsApp inquiries are not purchases.</p>
          {toggle('First 100 verified sales mode', config.firstHundredMode, (value) => update({ firstHundredMode: value }), true)}
          <p className="py-2 text-xs text-[#6D685F]">Verified-sales counter is not connected yet, so automatic shutoff is intentionally disabled in this preview.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border border-[#E4DDD0] bg-white p-5 sm:grid-cols-2">
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Visible duration (5–10 sec)
          <input type="number" min="5" max="10" value={config.visibleSeconds} onChange={(e) => update({ visibleSeconds: Number(e.target.value) })} className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Popup interval (25–40 sec)
          <input type="number" min="25" max="40" value={config.intervalSeconds} onChange={(e) => update({ intervalSeconds: Number(e.target.value) })} className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Offer 1
          <input value={config.offerOne} onChange={(e) => update({ offerOne: e.target.value })} className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm normal-case" />
        </label>
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Offer 2
          <input value={config.offerTwo} onChange={(e) => update({ offerTwo: e.target.value })} className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm normal-case" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} className="bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white">Save preview settings</button>
        <button type="button" onClick={() => { setConfig(popupNotificationDefaults); localStorage.removeItem(popupNotificationStorageKey); setSaved(false); }} className="border border-[#D8CFC0] px-5 py-3 text-xs font-semibold uppercase tracking-wider">Reset</button>
        {saved && <span role="status" className="text-xs text-[#25634B]">Saved in this browser.</span>}
      </div>
      <div className="border border-dashed border-[#D8CFC0] bg-[#F5F1E8] p-4 text-xs leading-5 text-[#6D685F]">
        <strong className="text-[#173D32]">Preview limitations:</strong> Settings use browser local storage and are not shared across customers. Verified order feed, server-side settings persistence, admin-wide preview and First 100 automation require a separate database migration and secure API integration before production.
      </div>
    </section>
  );
}
