import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ enabled: false, interval: 18, duration: 8, entries: [] });
  const [{ data: settings, error: settingsError }, { data: entries, error: entriesError }] = await Promise.all([
    supabase.from('gf_recent_purchase_notification_settings').select('enabled, interval_seconds, visible_seconds').eq('id', 'default').maybeSingle(),
    supabase.from('gf_recent_purchase_notifications').select('id, name, city, products, enabled, confirmed').eq('enabled', true).eq('confirmed', true).order('created_at', { ascending: false }).limit(100),
  ]);
  if (settingsError || entriesError) return NextResponse.json({ error: 'Unable to load purchase notifications.' }, { status: 503 });
  return NextResponse.json({
    enabled: settings?.enabled ?? false,
    interval: settings?.interval_seconds ?? 18,
    duration: settings?.visible_seconds ?? 8,
    entries: entries ?? [],
  }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
}
