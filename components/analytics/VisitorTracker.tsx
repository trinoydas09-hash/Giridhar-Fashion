'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const STORAGE_KEY = 'gf_analytics_visitor_v1';

function getVisitorId() {
  try {
    let id = window.localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = window.crypto.randomUUID();
      window.localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function getDeviceType(): 'Mobile' | 'Desktop' | 'Tablet' | 'Unknown' {
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet/.test(ua)) return 'Tablet';
  if (/mobile|android|iphone/.test(ua) || window.innerWidth < 768) return 'Mobile';
  if (window.innerWidth >= 768) return 'Desktop';
  return 'Unknown';
}

function getReferrerSource() {
  if (!document.referrer) return 'Direct';
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '').toLowerCase();
    if (/google\./.test(host)) return 'Google';
    if (/facebook\.com|fb\.com/.test(host)) return 'Facebook';
    if (/instagram\.com/.test(host)) return 'Instagram';
    if (/tiktok\.com/.test(host)) return 'TikTok';
    if (/youtube\.com|youtu\.be/.test(host)) return 'YouTube';
    return host.slice(0, 120) || 'Referral';
  } catch {
    return 'Referral';
  }
}

export function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || pathname.startsWith('/api')) return;
    if (/bot|crawler|spider|preview/i.test(navigator.userAgent)) return;

    const sessionId = getVisitorId();
    if (!sessionId) return;

    const deviceType = getDeviceType();
    const referrerSource = getReferrerSource();

    const send = (eventType: 'pageview' | 'heartbeat') => {
      void fetch('/api/visitor-analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          eventType,
          path: pathname,
          referrerSource,
          deviceType,
        }),
        keepalive: true,
      }).catch(() => {
        // Analytics must never interrupt the shopping experience.
      });
    };

    send('pageview');
    const heartbeat = window.setInterval(() => send('heartbeat'), 10000);
    return () => window.clearInterval(heartbeat);
  }, [pathname]);

  return null;
}
