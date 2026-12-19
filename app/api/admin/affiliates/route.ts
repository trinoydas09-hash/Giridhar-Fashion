import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/security/auth';
import { createSupabaseAdminClient, createSupabaseUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function authorize(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.authorized) return { response: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  const token = req.headers.get('authorization')?.replace(/^Bearer\\s+/i, '').trim();
  const client = createSupabaseAdminClient() ?? (token ? createSupabaseUserClient(token) : null);
  if (!client) return { response: NextResponse.json({ error: 'Admin database session unavailable. Check Supabase server configuration.' }, { status: 503 }) };
  return { auth, client };
}

export async function GET(req: NextRequest) {
  const access = await authorize(req);
  if ('response' in access) return access.response;
  const { client } = access;
  const includeArchived = req.nextUrl.searchParams.get('archived') === '1';
  let accountQuery = client.from('affiliate_accounts').select('*').order('created_at', { ascending: false });
  accountQuery = includeArchived ? accountQuery.not('deleted_at', 'is', null) : accountQuery.is('deleted_at', null);
  const [accounts, links, clicks, commissions, payouts, settings, orders] = await Promise.all([
    accountQuery,
    client.from('affiliate_links').select('*').order('created_at', { ascending: false }),
    client.from('affiliate_clicks').select('affiliate_user_id'),
    client.from('affiliate_commissions').select('*').order('created_at', { ascending: false }),
    client.from('affiliate_payout_requests').select('*').order('requested_at', { ascending: false }),
    client.from('affiliate_settings').select('*').eq('id', 'global').maybeSingle(),
    client.from('order_records').select('affiliate_code, total_amount, status, created_at').not('affiliate_code', 'is', null).order('created_at', { ascending: false }),
  ]);
  const err = accounts.error || links.error || clicks.error || commissions.error || payouts.error || settings.error || orders.error;
  if (err) return NextResponse.json({ error: err.message }, { status: 500 });
  return NextResponse.json({
    accounts: accounts.data || [], links: links.data || [], clicks: clicks.data || [],
    commissions: commissions.data || [], payouts: payouts.data || [], settings: settings.data, orders: orders.data || [],
  });
}

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('account_status'), userId: z.string().uuid(), status: z.enum(['active','suspended','rejected']) }),
  z.object({ action: z.literal('archive_account'), userId: z.string().uuid() }),
  z.object({ action: z.literal('restore_account'), userId: z.string().uuid() }),
  z.object({ action: z.literal('global_rate'), rate: z.number().min(0).max(100) }),
  z.object({ action: z.literal('payout_status'), payoutId: z.string().uuid(), status: z.enum(['processing','paid','rejected']), note: z.string().max(300).optional() }),
]);

export async function POST(req: NextRequest) {
  const access = await authorize(req);
  if ('response' in access) return access.response;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid affiliate admin action.' }, { status: 400 });
  const { client, auth } = access;
  const action = parsed.data;
  if (action.action === 'account_status') {
    const { error } = await client.from('affiliate_accounts').update({ status: action.status, updated_at: new Date().toISOString() }).eq('user_id', action.userId).is('deleted_at', null);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action.action === 'archive_account') {
    const { data: account, error: lookupError } = await client.from('affiliate_accounts').select('status').eq('user_id', action.userId).is('deleted_at', null).maybeSingle();
    if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 400 });
    if (!account) return NextResponse.json({ error: 'Affiliate account is already archived or does not exist.' }, { status: 409 });
    const { error } = await client.from('affiliate_accounts').update({ archived_status: account.status, status: 'suspended', deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('user_id', action.userId).is('deleted_at', null);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action.action === 'restore_account') {
    const { data: account, error: lookupError } = await client.from('affiliate_accounts').select('archived_status').eq('user_id', action.userId).not('deleted_at', 'is', null).maybeSingle();
    if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 400 });
    if (!account) return NextResponse.json({ error: 'Archived affiliate account was not found.' }, { status: 404 });
    const { error } = await client.from('affiliate_accounts').update({ status: account.archived_status || 'rejected', archived_status: null, deleted_at: null, updated_at: new Date().toISOString() }).eq('user_id', action.userId).not('deleted_at', 'is', null);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action.action === 'global_rate') {
    const { error } = await client.from('affiliate_settings').upsert({ id: 'global', global_commission_rate: action.rate, updated_at: new Date().toISOString(), updated_by: auth.email });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else {
    const updates: Record<string, unknown> = {
      status: action.status, admin_note: action.note || null,
      reviewed_at: new Date().toISOString(), reviewed_by: auth.email,
    };
    const { error, data } = await client.from('affiliate_payout_requests').update(updates).eq('id', action.payoutId).in('status', ['pending', 'processing']).select('id').maybeSingle();
    if (!error && !data) return NextResponse.json({ error: 'This payout request has already been reviewed.' }, { status: 409 });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
