'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

type PixelConfig = {
  is_enabled: boolean;
  pixel_id: string;
  track_page_view: boolean;
  track_view_content: boolean;
  track_add_to_cart: boolean;
  track_initiate_checkout: boolean;
  track_purchase: boolean;
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: (...args: unknown[]) => void;
    __giridharMetaPixelConfig?: PixelConfig;
    __giridharMetaPixelQueue?: Array<{ name: string; params?: Record<string, unknown> }>;
  }
}

const EVENT_TOGGLE: Record<string, keyof PixelConfig> = {
  PageView: 'track_page_view',
  ViewContent: 'track_view_content',
  AddToCart: 'track_add_to_cart',
  InitiateCheckout: 'track_initiate_checkout',
  Purchase: 'track_purchase',
};

export function MetaPixel() {
  const pathname = usePathname();
  const [config, setConfig] = useState<PixelConfig | null>(null);
  const lastPageView = useRef('');
  const initializedPixel = useRef('');

  useEffect(() => {
    let active = true;
    fetch('/api/meta-pixel/config', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: PixelConfig | null) => {
        if (active && data?.is_enabled && /^\d{6,20}$/.test(data.pixel_id)) {
          setConfig(data);
        }
      })
      .catch(() => {
        // Analytics should never block the storefront.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!config || typeof window === 'undefined') return;
    window.__giridharMetaPixelConfig = config;

    const w = window as Window & { fbq?: (...args: unknown[]) => void; _fbq?: (...args: unknown[]) => void };
    if (!w.fbq) {
      const fbq = function (...args: unknown[]) {
        const fn = fbq as typeof fbq & { callMethod?: (...items: unknown[]) => void; queue: unknown[][]; loaded?: boolean; version?: string };
        if (fn.callMethod) fn.callMethod(...args);
        else fn.queue.push(args);
      } as ((...args: unknown[]) => void) & { queue: unknown[][]; loaded?: boolean; version?: string };
      fbq.queue = [];
      fbq.loaded = true;
      fbq.version = '2.0';
      w.fbq = fbq;
      w._fbq = fbq;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      script.id = 'giridhar-meta-pixel-script';
      document.head.appendChild(script);
    }

    if (initializedPixel.current !== config.pixel_id) {
      w.fbq?.('init', config.pixel_id);
      initializedPixel.current = config.pixel_id;
    }

    const handleCustomEvent = (event: Event) => {
      const custom = event as CustomEvent<{ name: string; params?: Record<string, unknown> }>;
      const toggle = EVENT_TOGGLE[custom.detail?.name];
      if (!toggle || !config[toggle]) return;
      w.fbq?.('track', custom.detail.name, custom.detail.params || {});
    };
    window.addEventListener('giridhar:meta-pixel', handleCustomEvent);
    const queuedEvents = window.__giridharMetaPixelQueue || [];
    window.__giridharMetaPixelQueue = [];
    queuedEvents.forEach((queued) => {
      handleCustomEvent(new CustomEvent('giridhar:meta-pixel', { detail: queued }));
    });

    if (config.track_page_view) {
      const currentPath = pathname || '/';
      if (lastPageView.current !== currentPath) {
        lastPageView.current = currentPath;
        w.fbq?.('track', 'PageView');
      }
    }

    return () => {
      window.removeEventListener('giridhar:meta-pixel', handleCustomEvent);
    };
  }, [config, pathname]);

  return null;
}
