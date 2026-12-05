'use client';

import { useEffect, useMemo, useState } from 'react';

type PopupConfig = {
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
type PurchaseEvent = { id: string; productName: string; price: number; imageUrl: string | null; createdAt: string };
type PopupPayload = { config: PopupConfig; verifiedSales: number; purchases: PurchaseEvent[] };
type ActivePopup =
  | { kind: 'purchase'; event: PurchaseEvent }
  | { kind: 'offer' }
  | { kind: 'activity' };

const DEFAULTS: PopupConfig = {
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

export function PopupNotifications() {
  const [payload, setPayload] = useState<PopupPayload>({
    config: DEFAULTS,
    verifiedSales: 0,
    purchases: [],
  });
  const [active, setActive] = useState<ActivePopup | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const response = await fetch('/api/popup-notifications', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as PopupPayload;
        if (mounted) setPayload({
          config: { ...DEFAULTS, ...data.config },
          verifiedSales: Number(data.verifiedSales || 0),
          purchases: Array.isArray(data.purchases) ? data.purchases : [],
        });
      } catch {
        // Keep the storefront quiet if the notification service is unavailable.
      }
    };
    void load();
    const refresh = window.setInterval(load, 60000);
    return () => { mounted = false; window.clearInterval(refresh); };
  }, []);

  const config = payload.config;
  const showActivity = config.show_promotional_activity &&
    !(config.first_hundred_mode && payload.verifiedSales >= 100);
  const hasContent = config.enabled && !dismissed && (
    (config.show_real_purchases && payload.purchases.length > 0) ||
    config.show_promotional_offer ||
    showActivity
  );

  useEffect(() => {
    if (!hasContent) {
      setActive(null);
      return;
    }
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let nextTimer: ReturnType<typeof setTimeout> | undefined;
    let index = 0;
    const items: ActivePopup[] = [];
    if (config.show_real_purchases) {
      for (const event of payload.purchases) items.push({ kind: 'purchase', event });
    }
    if (config.show_promotional_offer) items.push({ kind: 'offer' });
    if (showActivity) items.push({ kind: 'activity' });

    const showNext = () => {
      if (!items.length) return;
      setActive(items[index % items.length]);
      index += 1;
      hideTimer = setTimeout(() => {
        setActive(null);
        const jitter = Math.floor(Math.random() * 16) - 8;
        const interval = Math.max(25, Math.min(40, config.interval_seconds + jitter));
        nextTimer = setTimeout(showNext, interval * 1000);
      }, Math.max(5, Math.min(10, config.visible_seconds)) * 1000);
    };
    nextTimer = setTimeout(showNext, 5000);
    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      if (nextTimer) clearTimeout(nextTimer);
    };
  }, [
    hasContent,
    config.show_real_purchases,
    config.show_promotional_offer,
    config.interval_seconds,
    config.visible_seconds,
    showActivity,
    payload.purchases,
  ]);

  const copy = useMemo(() => {
    if (!active) return null;
    if (active.kind === 'purchase') {
      return {
        eyebrow: 'ORDER CONFIRMED',
        title: 'A customer placed an order',
        detail: active.event.price > 0 ? `${active.event.productName} · ৳${active.event.price.toLocaleString('en-BD')}` : active.event.productName,
        image: active.event.imageUrl,
        note: 'Shown from an admin-confirmed store order.',
      };
    }
    if (active.kind === 'activity') {
      return {
        eyebrow: 'PROMOTIONAL ACTIVITY',
        title: 'Discover customer-favourite styles',
        detail: 'Explore the latest collection from GIRIDHAR FASHION.',
        image: null,
        note: 'Promotional message — not a customer purchase notification.',
      };
    }
    return {
      eyebrow: 'LIMITED-TIME OFFER',
      title: config.offer_one,
      detail: config.offer_two,
      image: null,
      note: 'Offer details are subject to availability.',
    };
  }, [active, config.offer_one, config.offer_two]);

  if (!hasContent || !copy) return null;

  return (
    <aside
      aria-live="polite"
      className={`fixed bottom-4 left-4 z-[80] w-[min(340px,calc(100vw-2rem))] border border-[#D8CBB5] bg-[#FAF8F2] p-4 shadow-xl transition-all duration-500 ${active ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-5 opacity-0'}`}
    >
      <button
        aria-label="Close notification"
        onClick={() => { setActive(null); setDismissed(true); }}
        className="absolute right-3 top-2 text-lg text-[#6B665D]"
      >×</button>
      <div className="flex gap-3 pr-5">
        {copy.image && <img src={copy.image} alt="" className="h-16 w-14 shrink-0 object-cover" />}
        <div className="min-w-0">
          <p className="text-[9px] font-semibold tracking-[0.2em] text-[#9A7A43]">{copy.eyebrow}</p>
          <p className="mt-2 font-serif text-base font-semibold text-[#173D32]">{copy.title}</p>
          <p className="mt-1 text-xs text-[#625E56]">{copy.detail}</p>
        </div>
      </div>
      <p className="mt-2 text-[10px] text-[#777066]">{copy.note}</p>
      <a href="/shop" className="mt-3 inline-block text-[10px] font-semibold uppercase tracking-wider text-[#173D32] underline underline-offset-4">Shop collection</a>
    </aside>
  );
}
