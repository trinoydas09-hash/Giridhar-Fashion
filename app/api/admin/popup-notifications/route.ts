import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/security/auth';
import { createPopupSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  enabled: z.boolean(),
  show_promotional_activity: z.boolean(),
  show_real_purchases: z.boolean(),
  show_promotional_offer: z.boolean(),
  first_hundred_mode: z.boolean(),
  visible_seconds: z.number().int().min(5).max(10),
  interval_seconds: z.number().int().min(25).max(40),
  offer_one: z.string().trim().min(1).max(120),
  offer_two: z.string().trim().min(1).max(120),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = createPopupSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: 'Database service is unavailable.' }, { status: 503 });

  const [{ data, error }, { count }] = await Promise.all([
    admin.from('popup_notification_settings').select('*').eq('id', 'default').maybeSingle(),
    admin.from('order_records').select('id', { count: 'exact', head: true })
      .in('status', ['confirmed', 'dispatched', 'completed']),
  ]);
  if (error) return NextResponse.json({ error: 'Popup settings table is not ready. Apply the feature migration first.' }, { status: 503 });
  return NextResponse.json({ settings: data, verifiedSales: count ?? 0 }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid popup settings.' }, { status: 400 });
  }

  const admin = createPopupSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: 'Database service is unavailable.' }, { status: 503 });
  const { data, error } = await admin.from('popup_notification_settings')
    .upsert({ id: 'default', ...parsed.data, updated_at: new Date().toISOString() }, { onConflict: 'id' })
    .select('*').single();
  if (error) return NextResponse.json({ error: 'Unable to save popup settings. Apply the feature migration first.' }, { status: 503 });
  return NextResponse.json({ settings: data });
}
