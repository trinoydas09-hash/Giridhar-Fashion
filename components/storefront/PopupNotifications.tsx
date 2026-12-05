'use client';

import { useEffect, useMemo, useState } from 'react';

type PopupConfig = {
  enabled: boolean;
  promotionalActivity: boolean;
  realPurchases: boolean;
  promoEnabled: boolean;
  visibleSeconds: number;
  intervalSeconds: number;
  firstHundredMode: boolean;
  confirmedSales: number;
  offerOne: string;
  offerTwo: string;
};

const STORAGE_KEY = 'gf-popup-notifications-preview-v1';
const DEFAULT_CONFIG: PopupConfig = {
  enabled: false,
  promotionalActivity: false,
  realPurchases: false,
  promoEnabled: true,
  visibleSeconds: 8,
  intervalSeconds: 32,
  firstHundredMode: true,
  confirmedSales: 0,
  offerOne: 'Buy 1 Hoodie — ৳699',
  offerTwo: 'Buy 2 Hoodies — ৳1,299',
};

export function PopupNotifications() {
  const [config, setConfig] = useState<PopupConfig>(DEFAULT_CONFIG);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setConfig({ ...DEFAULT_CONFIG, ...JSON.parse(saved) });
    } catch {
      setConfig(DEFAULT_CONFIG);
    }
    const sync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      try {
        setConfig({ ...DEFAULT_CONFIG, ...(event.newValue ? JSON.parse(event.newValue) : {}) });
      } catch {
        setConfig(DEFAULT_CONFIG);
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const showPromotionalActivity = config.promotionalActivity;
  const showOffer = config.promoEnabled;
  const canShow = config.enabled && !dismissed && (showPromotionalActivity || showOffer);

  useEffect(() => {
    if (!canShow) {
      setVisible(false);
      return;
    }
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let nextTimer: ReturnType<typeof setTimeout> | undefined;
    const showNext = () => {
      setVisible(true);
      hideTimer = setTimeout(() => {
        setVisible(false);
        const jitter = Math.floor(Math.random() * 16) - 8;
        nextTimer = setTimeout(showNext, Math.max(25, Math.min(40, config.intervalSeconds + jitter)) * 1000);
      }, Math.max(5, Math.min(10, config.visibleSeconds)) * 1000);
    };
    nextTimer = setTimeout(showNext, 5000);
    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      if (nextTimer) clearTimeout(nextTimer);
    };
  }, [canShow, config.intervalSeconds, config.visibleSeconds]);

  const message = useMemo(() => {
    if (showOffer) return { eyebrow: 'LIMITED-TIME OFFER', title: config.offerOne, detail: config.offerTwo };
    return { eyebrow: 'POPULAR CHOICE', title: 'Explore customer-favourite styles', detail: 'Discover the collection at GIRIDHAR FASHION.' };
  }, [showOffer, config.offerOne, config.offerTwo]);

  if (!canShow) return null;

  return (
    <aside
      aria-live="polite"
      className={`fixed bottom-4 left-4 z-[80] w-[min(340px,calc(100vw-2rem))] border border-[#D8CBB5] bg-[#FAF8F2] p-4 shadow-xl transition-all duration-500 ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-5 opacity-0'}`}
    >
      <button aria-label="Close notification" onClick={() => { setVisible(false); setDismissed(true); }} className="absolute right-3 top-2 text-lg text-[#6B665D]">×</button>
      <p className="text-[9px] font-semibold tracking-[0.2em] text-[#9A7A43]">{showPromotionalActivity ? 'PROMOTIONAL ACTIVITY' : message.eyebrow}</p>
      <p className="mt-2 pr-5 font-serif text-lg font-semibold text-[#173D32]">{message.title}</p>
      <p className="mt-1 text-xs text-[#625E56]">{message.detail}</p>
      {showPromotionalActivity && <p className="mt-2 text-[10px] text-[#777066]">Promotional message — not a customer purchase notification.</p>}
      <a href="/shop" className="mt-3 inline-block text-[10px] font-semibold uppercase tracking-wider text-[#173D32] underline underline-offset-4">Shop collection</a>
    </aside>
  );
}

export const popupNotificationStorageKey = STORAGE_KEY;
export const popupNotificationDefaults = DEFAULT_CONFIG;
export type PopupNotificationConfig = PopupConfig;
