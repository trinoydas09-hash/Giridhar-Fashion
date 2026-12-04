import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const eventSchema = z.object({
  sessionId: z.string().uuid(),
  eventType: z.enum(['pageview', 'heartbeat']),
  path: z.string().trim().min(1).max(300).refine((value) => value.startsWith('/') && !value.startsWith('//')),
  referrerSource: z.string().trim().max(120).default('Direct'),
  deviceType: z.enum(['Mobile', 'Desktop', 'Tablet', 'Unknown']).default('Unknown'),
});

export async function POST(req: NextRequest) {
  const parsed = eventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid analytics event.' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });

  const event = parsed.data;
  const { error: sessionError } = await admin
    .from('gf_visitor_sessions')
    .upsert({
      session_id: event.sessionId,
      last_seen_at: new Date().toISOString(),
      last_path: event.path,
      referrer_source: event.referrerSource || 'Direct',
      device_type: event.deviceType,
    }, { onConflict: 'session_id' });

  if (sessionError) {
    return NextResponse.json({ error: 'Could not record visitor session.' }, { status: 500 });
  }

  if (event.eventType === 'pageview') {
    const { error: viewError } = await admin
      .from('gf_page_views')
      .insert({ session_id: event.sessionId, path: event.path });
    if (viewError) {
      return NextResponse.json({ error: 'Could not record page view.' }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true }, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
