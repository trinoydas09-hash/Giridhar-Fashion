'use client';

import React, { useEffect, useState } from 'react';

type Settings = {
  is_enabled: boolean;
  pixel_id: string;
  track_page_view: boolean;
  track_view_content: boolean;
  track_add_to_cart: boolean;
  track_initiate_checkout: boolean;
  track_purchase: boolean;
};

const defaults: Settings = {
  is_enabled: false,
  pixel_id: '',
  track_page_view: true,
  track_view_content: true,
  track_add_to_cart: true,
  track_initiate_checkout: true,
  track_purchase: true,
};

export function MetaPixelSettingsPanel({
  token,
  onNotice,
}: {
  token: string;
  onNotice: (type: 'ok' | 'err', text: string) => void;
}) {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/meta-pixel', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to load Meta Pixel settings.');
        if (active) setSettings({ ...defaults, ...data });
      })
      .catch((error) => {
        if (active) onNotice('err', error instanceof Error ? error.message : 'Unable to load Meta Pixel settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, onNotice]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/meta-pixel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save Meta Pixel settings.');
      setSettings({ ...defaults, ...data.settings });
      onNotice('ok', 'Meta Pixel settings saved.');
    } catch (error) {
      onNotice('err', error instanceof Error ? error.message : 'Unable to save Meta Pixel settings.');
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key: keyof Settings, label: string) => (
    <label className="flex items-center justify-between gap-4 py-2 text-sm text-[#393833]">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={Boolean(settings[key])}
        onChange={(event) => setSettings((current) => ({ ...current, [key]: event.target.checked }))}
      />
    </label>
  );

  return (
    <section className="max-w-4xl bg-white border border-[#E4DDD0] p-6 sm:p-8 space-y-5">
      <div className="border-b border-[#E4DDD0] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B99A61]">Marketing Analytics</p>
        <h2 className="font-serif text-2xl font-semibold text-[#242424] mt-1">Meta Pixel & Conversions API</h2>
        <p className="text-xs text-[#68645D] mt-2">
          Control browser events here. The Conversions API access token is stored only as a server-side Vercel secret.
        </p>
      </div>

      {loading ? <p className="text-sm text-[#68645D]">Loading Pixel settings…</p> : (
        <>
          {toggle('is_enabled', 'Enable Meta Pixel')}
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Meta Pixel ID</label>
            <input
              type="text"
              inputMode="numeric"
              value={settings.pixel_id}
              onChange={(event) => setSettings((current) => ({ ...current, pixel_id: event.target.value.trim() }))}
              placeholder="Enter your Pixel ID"
              className="w-full border border-[#D8CFC0] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="border-t border-[#E4DDD0] pt-3">
            <p className="text-xs font-semibold uppercase mb-1">Event Tracking</p>
            {toggle('track_page_view', 'PageView')}
            {toggle('track_view_content', 'ViewContent')}
            {toggle('track_add_to_cart', 'AddToCart')}
            {toggle('track_initiate_checkout', 'InitiateCheckout')}
            {toggle('track_purchase', 'Purchase (admin confirms order)')}
          </div>
          <div className="bg-[#FAF9F6] border border-[#E4DDD0] p-3 text-xs text-[#68645D]">
            Purchase is sent from the server when an order changes from Pending to Confirmed. Rejected orders are not sent. Confirmation is an order-status signal and does not independently verify that COD or online payment has been collected.
          </div>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || (settings.is_enabled && !/^\d{6,20}$/.test(settings.pixel_id))}
            className="px-7 py-3 bg-[#173D32] text-[#FAF9F6] text-xs font-bold uppercase tracking-wider disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Meta Pixel Settings'}
          </button>
        </>
      )}
    </section>
  );
}
