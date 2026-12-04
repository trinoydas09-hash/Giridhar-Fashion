import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/security/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Production database is unavailable.' }, { status: 503 });
  }

  const { data, error } = await admin.rpc('gf_visitor_analytics_summary');
  if (error) {
    return NextResponse.json({ error: 'Unable to load visitor analytics.' }, { status: 500 });
  }

  return NextResponse.json(data, {
    status: 200,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
