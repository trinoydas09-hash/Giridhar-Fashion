'use client';

export function trackMetaPixel(
  name: 'ViewContent' | 'AddToCart' | 'InitiateCheckout',
  params: Record<string, unknown>
) {
  if (typeof window === 'undefined') return;
  const event = { name, params };
  if (!window.__giridharMetaPixelConfig || !window.fbq) {
    window.__giridharMetaPixelQueue = [...(window.__giridharMetaPixelQueue || []), event];
    return;
  }
  window.dispatchEvent(
    new CustomEvent('giridhar:meta-pixel', { detail: event })
  );
}
