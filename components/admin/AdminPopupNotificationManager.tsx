'use client';

import { useCallback, useEffect, useState } from 'react';

type Settings = {
  enabled: boolean;
  show_promotional_activity: boolean;
  show_real_purchases: boolean;
  show_promotional_offer: boolean;
  first_hundred_mode: boolean;
  visible_seconds: number;
  interval_seconds: number;
  offer_one: string;
  offer_two: string;
};
const DEFAULTS: Settings = {
  enabled: false,
  show_promotional_activity: false,
  show_real_purchases: false,
  show_promotional_offer: true,
  first_hundred_mode: true,
  visible_seconds: 8,
  interval_seconds: 32,
  offer_one: 'Buy 1 Hoodie — ৳699',
  offer_two: 'Buy 2 Hoodies — ৳1,299',
};

export function AdminPopupNotificationManager({ token }: { token: string }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [verifiedSales, setVerifiedSales] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/popup-notifications', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load popup settings.');
      setSettings({ ...DEFAULTS, ...(data.settings || {}) });
      setVerifiedSales(Number(data.verifiedSales || 0));
      setNotice('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to load popup settings.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const update = (patch: Partial<Settings>) => setSettings((current) => ({ ...current, ...patch }));
  const toggle = (label: string, key: keyof Settings, disabled = false) => (
    <label className={`flex items-center justify-between gap-4 border-b border-[#E9E2D7] py-3 text-sm ${disabled ? 'opacity-60' : ''}`}>
      <span>{label}</span>
      <input type="checkbox" checked={Boolean(settings[key])} disabled={disabled}
        onChange={(event) => update({ [key]: event.target.checked } as Partial<Settings>)}
        className="h-4 w-4 accent-[#173D32]" />
    </label>
  );

  const save = async () => {
    setSaving(true);
    setNotice('');
    try {
      const response = await fetch('/api/admin/popup-notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save settings.');
      setSettings({ ...DEFAULTS, ...data.settings });
      setNotice('Settings saved to the shared database.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const activityStopped = settings.first_hundred_mode && verifiedSales >= 100;

  if (loading) return <p className="text-sm text-[#6D685F]">Loading popup settings…</p>;

  return (
    <section className="max-w-3xl space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="border border-[#E4DDD0] bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#777066]">Verified sales</p>
          <p className="mt-1 font-serif text-2xl text-[#173D32]">{verifiedSales}</p>
          <p className="mt-1 text-[10px] text-[#777066]">Confirmed, dispatched or completed orders</p>
        </div>
        <div className="border border-[#E4DDD0] bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#777066]">First 100 mode</p>
          <p className="mt-1 font-serif text-2xl text-[#173D32]">{activityStopped ? 'Completed' : `${Math.max(0, 100 - verifiedSales)} to go`}</p>
          <p className="mt-1 text-[10px] text-[#777066]">Promotional activity auto-stops at 100</p>
        </div>
      </div>

      <div className="border border-[#E4DDD0] bg-white p-5">
        <h2 className="font-serif text-xl font-semibold text-[#173D32]">Storefront popup controls</h2>
        <p className="mt-1 text-xs text-[#6D685F]">Settings are shared across visitors. The system stays off until you enable it.</p>
        <div className="mt-4">
          {toggle('Enable popup system', 'enabled')}
          {toggle('Show promotional activity (clearly labelled)', 'show_promotional_activity', activityStopped)}
          {toggle('Show real confirmed orders', 'show_real_purchases')}
          {toggle('Show promotional offer', 'show_promotional_offer')}
          {toggle('Automatically stop promotional activity after 100 verified sales', 'first_hundred_mode')}
        </div>
        {activityStopped && <p className="mt-3 text-xs text-[#25634B]">100 verified sales reached. Promotional activity is automatically hidden.</p>}
        <p className="mt-3 text-xs text-[#8B4D24]">Purchase alerts use only admin-confirmed orders. Customer names and phone numbers are never shown. Pending WhatsApp inquiries are excluded.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 border border-[#E4DDD0] bg-white p-5 sm:grid-cols-2">
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Visible duration (5–10 sec)
          <input type="number" min="5" max="10" value={settings.visible_seconds}
            onChange={(e) => update({ visible_seconds: Number(e.target.value) })}
            className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Popup interval (25–40 sec)
          <input type="number" min="25" max="40" value={settings.interval_seconds}
            onChange={(e) => update({ interval_seconds: Number(e.target.value) })}
            className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Offer 1
          <input value={settings.offer_one} maxLength={120}
            onChange={(e) => update({ offer_one: e.target.value })}
            className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm normal-case" />
        </label>
        <label className="text-xs font-semibold uppercase text-[#5A5853]">Offer 2
          <input value={settings.offer_two} maxLength={120}
            onChange={(e) => update({ offer_two: e.target.value })}
            className="mt-2 w-full border border-[#D8CFC0] px-3 py-2 text-sm normal-case" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void save()} disabled={saving}
          className="bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50">
          {saving ? 'Saving…' : 'Save settings'}
        </button>
        <button type="button" onClick={() => setPreview((value) => !value)}
          className="border border-[#D8CFC0] px-5 py-3 text-xs font-semibold uppercase tracking-wider">
          {preview ? 'Hide preview' : 'Preview offer'}
        </button>
        <button type="button" onClick={() => void load()}
          className="border border-[#D8CFC0] px-5 py-3 text-xs font-semibold uppercase tracking-wider">Refresh</button>
      </div>
      {notice && <p role="status" className="text-xs text-[#25634B]">{notice}</p>}
      {preview && <div className="max-w-sm border border-[#D8CBB5] bg-[#FAF8F2] p-4 shadow">
        <p className="text-[9px] font-semibold tracking-[0.2em] text-[#9A7A43]">LIMITED-TIME OFFER · PREVIEW</p>
        <p className="mt-2 font-serif text-lg font-semibold text-[#173D32]">{settings.offer_one}</p>
        <p className="mt-1 text-xs text-[#625E56]">{settings.offer_two}</p>
      </div>}
    </section>
  );
}
