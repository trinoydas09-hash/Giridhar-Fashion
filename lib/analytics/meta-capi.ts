import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { OrderRecord } from '@/types/store';

type SendResult = { sent: boolean; skipped?: string; error?: string };

export async function sendMetaPurchaseEvent(order: OrderRecord): Promise<SendResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { sent: false, skipped: 'Supabase admin client unavailable.' };

  const [{ data: settings, error: settingsError }, { data: latestOrder, error: orderError }] =
    await Promise.all([
      admin
        .from('meta_pixel_settings')
        .select('is_enabled, pixel_id, track_purchase')
        .eq('id', 'default')
        .maybeSingle(),
      admin
        .from('order_records')
        .select('meta_purchase_event_sent_at')
        .eq('id', order.id)
        .maybeSingle(),
    ]);

  if (settingsError) return { sent: false, error: settingsError.message };
  if (orderError) return { sent: false, error: orderError.message };
  if (!settings?.is_enabled || !settings.track_purchase || !/^\d{6,20}$/.test(settings.pixel_id || '')) {
    return { sent: false, skipped: 'Purchase tracking is disabled or Pixel ID is missing.' };
  }
  if (latestOrder?.meta_purchase_event_sent_at) {
    return { sent: false, skipped: 'Purchase event was already sent for this order.' };
  }

  const accessToken = process.env.META_CAPI_ACCESS_TOKEN;
  if (!accessToken) return { sent: false, skipped: 'META_CAPI_ACCESS_TOKEN is not configured in Vercel.' };

  const eventId = `giridhar-order-${order.id}`;
  const contents = (order.items || []).map((item) => ({
    id: item.product_id,
    quantity: Number(item.quantity) || 1,
    item_price: Number(item.unit_price) || 0,
  }));
  const numItems = contents.reduce((sum, item) => sum + item.quantity, 0);

  try {
    const response = await fetch(
      `https://graph.facebook.com/v25.0/${settings.pixel_id}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [{
            event_name: 'Purchase',
            event_time: Math.floor(Date.now() / 1000),
            event_id: eventId,
            action_source: 'website',
            user_data: {},
            custom_data: {
              currency: 'BDT',
              value: Number(order.total_amount) || 0,
              order_id: order.reference_code,
              content_type: 'product',
              content_ids: contents.map((item) => item.id),
              contents,
              num_items: numItems,
            },
          }],
        }),
        cache: 'no-store',
      }
    );

    const result = await response.json().catch(() => ({}));
    if (!response.ok || Number(result.events_received || 0) < 1) {
      return {
        sent: false,
        error: result.error?.message || `Meta Conversions API returned HTTP ${response.status}.`,
      };
    }

    const { error: markError } = await admin
      .from('order_records')
      .update({
        meta_purchase_event_sent_at: new Date().toISOString(),
        meta_purchase_event_id: eventId,
      })
      .eq('id', order.id)
      .is('meta_purchase_event_sent_at', null);
    if (markError) {
      return { sent: false, error: `Meta accepted the event, but its sent marker could not be saved: ${markError.message}` };
    }

    return { sent: true };
  } catch (error) {
    return { sent: false, error: error instanceof Error ? error.message : 'Meta CAPI request failed.' };
  }
}
