import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/security/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const settingsSchema = z.object({
  is_enabled: z.boolean(),
  pixel_id: z.string().trim().regex(/^(|[0-9]{6,20})$/, 'Enter a valid Meta Pixel ID.'),
  track_page_view: z.boolean(),
  track_view_content: z.boolean(),
  track_add_to_cart: z.boolean(),
  track_initiate_checkout: z.boolean(),
  track_purchase: z.boolean(),
}).refine((settings) => !settings.is_enabled || /^[0-9]{6,20}$/.test(settings.pixel_id), {
  message: 'A valid Pixel ID is required before enabling Meta Pixel.',
});

export async function GET(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Production database is unavailable.' }, { status: 503 });
  }

  const { data, error } = await admin
    .from('meta_pixel_settings')
    .select('is_enabled, pixel_id, track_page_view, track_view_content, track_add_to_cart, track_initiate_checkout, track_purchase')
    .eq('id', 'default')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data || {
    is_enabled: false,
    pixel_id: '',
    track_page_view: true,
    track_view_content: true,
    track_add_to_cart: true,
    track_initiate_checkout: true,
    track_purchase: true,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = settingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error?.issues?.[0]?.message || 'Invalid Meta Pixel settings.' },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Production database is unavailable.' }, { status: 503 });
  }

  const { data, error } = await admin
    .from('meta_pixel_settings')
    .upsert({ id: 'default', ...parsed.data, updated_at: new Date().toISOString() })
    .select('is_enabled, pixel_id, track_page_view, track_view_content, track_add_to_cart, track_initiate_checkout, track_purchase')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ settings: data }, { status: 200 });
}
