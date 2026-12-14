import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/security/auth';
import { createSupabaseUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const entrySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  products: z.array(z.string().trim().min(1).max(100)).min(1).max(10),
  enabled: z.boolean().default(true),
  confirmed: z.boolean().default(false),
});
const settingsSchema = z.object({
  enabled: z.boolean(),
  interval: z.number().int().min(10).max(120),
  duration: z.number().int().min(4).max(20),
});
async function getClient(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) return { response: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  const bearer = req.headers.get('authorization')?.replace(/^Bearer\\s+/i, '').trim();
  const client = bearer ? createSupabaseUserClient(bearer) : null;
  if (!client) return { response: NextResponse.json({ error: 'Authenticated database session required.' }, { status: 401 }) };
  return { client };
}
export async function GET(req: NextRequest) {
  const access = await getClient(req);
  if ('response' in access) return access.response;
  const [{ data: entries, error }, { data: settings, error: settingsError }] = await Promise.all([
    access.client.from('gf_recent_purchase_notifications').select('*').order('created_at', { ascending: false }),
    access.client.from('gf_recent_purchase_notification_settings').select('*').eq('id', 'default').single(),
  ]);
  if (error || settingsError) return NextResponse.json({ error: 'Unable to load notification data.' }, { status: 500 });
  return NextResponse.json({ entries, settings: { enabled: settings.enabled, interval: settings.interval_seconds, duration: settings.visible_seconds } });
}
export async function POST(req: NextRequest) {
  const access = await getClient(req);
  if ('response' in access) return access.response;
  try {
    const body = await req.json();
    if (body.action === 'settings') {
      const parsed = settingsSchema.safeParse(body.settings);
      if (!parsed.success) return NextResponse.json({ error: 'Invalid settings.' }, { status: 400 });
      const { enabled, interval, duration } = parsed.data;
      const { error } = await access.client.from('gf_recent_purchase_notification_settings').upsert({
        id: 'default', enabled, interval_seconds: interval, visible_seconds: duration, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    if (body.action === 'delete') {
      const id = z.string().uuid().safeParse(body.id);
      if (!id.success) return NextResponse.json({ error: 'Invalid record ID.' }, { status: 400 });
      const { error } = await access.client.from('gf_recent_purchase_notifications').delete().eq('id', id.data);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    const parsed = entrySchema.safeParse(body.entry);
    if (!parsed.success) return NextResponse.json({ error: 'Please check the customer and product details.' }, { status: 400 });
    const entry = parsed.data;
    const payload = { name: entry.name, city: entry.city, products: entry.products, enabled: entry.enabled, confirmed: entry.confirmed, updated_at: new Date().toISOString() };
    const result = entry.id
      ? await access.client.from('gf_recent_purchase_notifications').update(payload).eq('id', entry.id).select().single()
      : await access.client.from('gf_recent_purchase_notifications').insert(payload).select().single();
    if (result.error) throw result.error;
    return NextResponse.json({ entry: result.data });
  } catch {
    return NextResponse.json({ error: 'Unable to save notification. Please try again.' }, { status: 500 });
  }
}
