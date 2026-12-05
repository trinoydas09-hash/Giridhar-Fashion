import { NextResponse } from 'next/server';
import { createPopupSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const DEFAULTS = {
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

export async function GET() {
  const admin = createPopupSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ config: DEFAULTS, verifiedSales: 0, purchases: [] }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  }

  const [{ data: settings }, { count: verifiedSales }] = await Promise.all([
    admin.from('popup_notification_settings').select('*').eq('id', 'default').maybeSingle(),
    admin.from('order_records').select('id', { count: 'exact', head: true })
      .in('status', ['confirmed', 'dispatched', 'completed']),
  ]);

  const salesCount = verifiedSales ?? 0;
  const config = { ...DEFAULTS, ...(settings || {}) };
  if (config.first_hundred_mode && salesCount >= 100) {
    config.show_promotional_activity = false;
  }

  let purchases: Array<{ id: string; productName: string; imageUrl: string | null; createdAt: string }> = [];
  if (config.show_real_purchases) {
    const { data: rows } = await admin.from('order_records')
      .select('id, items, created_at, status')
      .in('status', ['confirmed', 'dispatched', 'completed'])
      .order('created_at', { ascending: false })
      .limit(12);

    const productIds = Array.from(new Set((rows || []).flatMap((row: any) =>
      Array.isArray(row.items) ? row.items.map((item: any) => item.product_id).filter(Boolean) : []
    )));
    const { data: images } = productIds.length
      ? await admin.from('product_images').select('product_id, url, is_primary, display_order').in('product_id', productIds)
      : { data: [] as any[] };
    const imageByProduct = new Map<string, string>();
    for (const img of images || []) {
      if (!imageByProduct.has(img.product_id) || img.is_primary) imageByProduct.set(img.product_id, img.url);
    }

    purchases = (rows || []).flatMap((row: any) => {
      const items = Array.isArray(row.items) ? row.items : [];
      const first = items[0];
      if (!first?.product_name) return [];
      return [{
        id: row.id,
        productName: String(first.product_name).slice(0, 100),
        price: Number(first.unit_price || 0),
        imageUrl: first.product_id ? imageByProduct.get(first.product_id) || null : null,
        createdAt: row.created_at,
      }];
    });
  }

  return NextResponse.json({ config, verifiedSales: salesCount, purchases }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
