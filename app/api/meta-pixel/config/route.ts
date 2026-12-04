import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ is_enabled: false, pixel_id: '' }, { status: 200 });
    }

    const { data, error } = await admin
      .from('meta_pixel_settings')
      .select('is_enabled, pixel_id, track_page_view, track_view_content, track_add_to_cart, track_initiate_checkout, track_purchase')
      .eq('id', 'default')
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ is_enabled: false, pixel_id: '' }, { status: 200 });
    }

    return NextResponse.json(data, {
      status: 200,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch {
    return NextResponse.json({ is_enabled: false, pixel_id: '' }, { status: 200 });
  }
}
