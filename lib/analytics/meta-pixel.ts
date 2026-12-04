'use client';

export function trackMetaPixel(
  name: 'ViewContent' | 'AddToCart' | 'InitiateCheckout',
  params: Record<string, unknown>
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('giridhar:meta-pixel', {
      detail: { name, params },
    })
  );
}
