import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/security/auth';
import { getAdminStoreSnapshot } from '@/lib/services/store-repository';
import { createSupabaseAdminClient, createSupabaseUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
    const userClient = bearer ? createSupabaseUserClient(bearer) : null;

    // The request has already passed the admin and MFA checks above. Prefer the
    // service-role client for the admin snapshot so RLS read policies cannot
    // silently hide product_images or product_variants from the editor.
    const adminClient = createSupabaseAdminClient();
    if (!adminClient) {
      return NextResponse.json(
        { error: 'Admin database access is not configured. Product data was not loaded.' },
        { status: 503 }
      );
    }
    const snapshot = await getAdminStoreSnapshot(adminClient);
    return NextResponse.json(snapshot, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load admin dashboard data.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
