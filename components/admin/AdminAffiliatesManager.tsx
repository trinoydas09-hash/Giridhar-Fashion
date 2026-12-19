'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

type Account = {
  user_id: string;
  affiliate_code: string;
  full_name: string;
  email: string;
  whatsapp_number: string;
  status: string;
  deleted_at?: string | null;
};
type AffiliateLink = { affiliate_user_id: string };
type Click = { affiliate_user_id: string };
type Commission = {
  id: string;
  affiliate_user_id: string;
  order_reference: string;
  sale_amount: number | string;
  commission_rate: number | string;
  commission_amount: number | string;
  status: string;
};
type Payout = {
  id: string;
  affiliate_user_id: string;
  amount: number | string;
  status: string;
  requested_at: string;
};
type Order = {
  affiliate_code: string;
  total_amount: number | string;
  status: string;
};
type AdminAffiliateData = {
  accounts: Account[];
  links: AffiliateLink[];
  clicks: Click[];
  commissions: Commission[];
  payouts: Payout[];
  orders: Order[];
  settings: { global_commission_rate: number | string } | null;
};

type Props = { token: string; onNotice: (type: 'ok' | 'err', text: string) => void };

export function AdminAffiliatesManager({ token, onNotice }: Props) {
  const [data, setData] = useState<AdminAffiliateData | null>(null);
  const [rate, setRate] = useState('10');
  const [busy, setBusy] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const onNoticeRef = useRef(onNotice);

  useEffect(() => { onNoticeRef.current = onNotice; }, [onNotice]);

  const load = useCallback(async (archived = showArchived) => {
    try {
      const res = await fetch('/api/admin/affiliates' + (archived ? '?archived=1' : ''), {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to load affiliates.');
      const result = json as AdminAffiliateData;
      setData(result);
      setRate(String(result.settings?.global_commission_rate ?? 10));
    } catch (e) {
      onNoticeRef.current('err', e instanceof Error ? e.message : 'Unable to load affiliates.');
    }
  }, [token, showArchived]);

  useEffect(() => { void load(); }, [load]);

  const action = async (body: Record<string, unknown>, success: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/affiliates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed.');
      onNoticeRef.current('ok', success);
      await load();
    } catch (e) {
      onNoticeRef.current('err', e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <div className="border bg-white p-8 text-sm">Loading affiliate accounts…</div>;

  const clickCount = (id: string) => data.clicks.filter((x) => x.affiliate_user_id === id).length;
  const commissionSum = (id: string, status?: string) =>
    data.commissions
      .filter((x) => x.affiliate_user_id === id && (!status || x.status === status))
      .reduce((n, x) => n + Number(x.commission_amount), 0);
  const payoutSum = (id: string) =>
    data.payouts
      .filter((x) => x.affiliate_user_id === id && x.status === 'paid')
      .reduce((n, x) => n + Number(x.amount), 0);
  const pendingOrders = (code: string) =>
    data.orders.filter((x) => x.affiliate_code === code && x.status === 'pending_whatsapp');
  const pendingSum = (code: string) =>
    Math.round(
      pendingOrders(code).reduce((n, x) => n + Number(x.total_amount || 0), 0) *
      Number(data.settings?.global_commission_rate || 10)
    ) / 100;

  return (
    <div className="space-y-6">
      <section className="border bg-white p-5 space-y-4">
        <div>
          <p className="text-[10px] uppercase tracking-[.18em] text-[#B99A61]">Affiliate Programme Settings</p>
          <h2 className="font-serif text-2xl">Global Commission Rate</h2>
          <p className="text-xs text-[#666]">One rate applies to all active affiliates. Existing commission records keep their saved rate.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs">Commission percentage
            <input type="number" min="0" max="100" step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} className="block mt-1 border p-3 w-36" />
          </label>
          <button disabled={busy} onClick={() => void action({ action: 'global_rate', rate: Number(rate) }, 'Global commission rate updated.')} className="bg-[#173D32] text-white px-5 py-3 text-xs uppercase disabled:opacity-50">Save Global Rate</button>
          <span className="text-xs text-[#777]">Current: {data.settings?.global_commission_rate ?? 10}%</span>
        </div>
      </section>

      <section className="border bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl">Affiliate Accounts</h2>
            <p className="text-xs text-[#666]">{data.accounts.length} {showArchived ? 'archived accounts' : 'registered accounts'}</p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const next = !showArchived;
              setShowArchived(next);
              void load(next);
            }}
            className="border border-[#D8CFC0] px-4 py-2 text-xs font-medium text-[#173D32] disabled:opacity-50"
          >
            {showArchived ? '← Back to All Active Accounts' : 'View Archived Accounts'}
          </button>
        </div>
        {data.accounts.length === 0 ? (
          <p className="text-sm text-[#777]">{showArchived ? 'No archived affiliate accounts.' : 'No affiliate applications yet.'}</p>
        ) : data.accounts.map((a) => (
          <article key={a.user_id} className="border p-4 space-y-3">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-semibold text-sm">{a.full_name}</p>
                <p className="text-xs text-[#666]">{a.email} · {a.whatsapp_number}</p>
                <p className="text-[11px] text-[#777] mt-1">ID: {a.affiliate_code} · {clickCount(a.user_id)} clicks</p>
                {a.deleted_at && <p className="text-[11px] text-[#8A5B20] mt-1">Archived: {new Date(a.deleted_at).toLocaleString('en-BD')}</p>}
              </div>
              <span className="text-xs uppercase font-semibold">{showArchived ? 'ARCHIVED' : a.status}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <p>Earned: ৳{commissionSum(a.user_id, 'approved').toLocaleString('en-BD')}</p>
              <p>Pending: ৳{pendingSum(a.affiliate_code).toLocaleString('en-BD')} ({pendingOrders(a.affiliate_code).length} orders)</p>
              <p>Paid: ৳{payoutSum(a.user_id).toLocaleString('en-BD')}</p>
              <p>Links: {data.links.filter((x) => x.affiliate_user_id === a.user_id).length}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {showArchived ? (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Restore this affiliate account to the active accounts list?')) {
                      void action({ action: 'restore_account', userId: a.user_id }, 'Affiliate account restored.');
                    }
                  }}
                  className="bg-[#173D32] text-white px-3 py-2 text-[10px] uppercase disabled:opacity-50"
                >Restore Account</button>
              ) : (
                <>
                  {a.status !== 'active' && <button disabled={busy} onClick={() => void action({ action: 'account_status', userId: a.user_id, status: 'active' }, 'Affiliate approved.')} className="bg-[#173D32] text-white px-3 py-2 text-[10px] uppercase">Approve</button>}
                  {a.status !== 'suspended' && <button disabled={busy} onClick={() => void action({ action: 'account_status', userId: a.user_id, status: 'suspended' }, 'Affiliate suspended.')} className="border px-3 py-2 text-[10px] uppercase">Suspend</button>}
                  {a.status !== 'rejected' && <button disabled={busy} onClick={() => void action({ action: 'account_status', userId: a.user_id, status: 'rejected' }, 'Affiliate application rejected.')} className="border border-red-200 text-red-700 px-3 py-2 text-[10px] uppercase">Reject</button>}
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm('Archive this affiliate account? It will disappear from the main list, but its links, orders, commissions and payout history will be preserved. You can restore it later from Archived Accounts.')) {
                        void action({ action: 'archive_account', userId: a.user_id }, 'Affiliate account moved to Archived Accounts.');
                      }
                    }}
                    className="border border-red-200 text-red-700 px-3 py-2 text-[10px] uppercase disabled:opacity-50"
                  >Delete / Archive</button>
                </>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className="border bg-white p-5 space-y-3">
        <h2 className="font-serif text-2xl">Conversion & Commission History</h2>
        {data.commissions.length === 0 ? <p className="text-xs text-[#777]">No affiliate sales yet.</p> : data.commissions.map((c) => {
          const account = data.accounts.find((x) => x.user_id === c.affiliate_user_id);
          return <div key={c.id} className="border-b py-3 flex flex-wrap justify-between gap-3 text-xs">
            <div><p className="font-semibold">{account?.full_name || 'Affiliate'} · {c.order_reference}</p><p className="text-[#777] mt-1">Sale ৳{Number(c.sale_amount).toLocaleString('en-BD')} · Rate {c.commission_rate}%</p></div>
            <b>৳{Number(c.commission_amount).toLocaleString('en-BD')} · {c.status}</b>
          </div>;
        })}
      </section>

      <section className="border bg-white p-5 space-y-3">
        <h2 className="font-serif text-2xl">Payout Requests</h2>
        {data.payouts.length === 0 ? <p className="text-xs text-[#777]">No payout requests.</p> : data.payouts.map((p) => {
          const account = data.accounts.find((x) => x.user_id === p.affiliate_user_id);
          return <article key={p.id} className="border p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">{account?.full_name || 'Affiliate'} · ৳{Number(p.amount).toLocaleString('en-BD')}</p>
              <p className="text-xs text-[#666]">{account?.whatsapp_number} · {new Date(p.requested_at).toLocaleString('en-BD')} · {p.status}</p>
              {account?.whatsapp_number && <a className="inline-block text-xs text-[#173D32] underline mt-1" href={`https://wa.me/${String(account.whatsapp_number).replace(/\\D/g, '')}`} target="_blank" rel="noreferrer">Contact Affiliate on WhatsApp</a>}
            </div>
            <div className="flex flex-wrap gap-2">
              {p.status === 'pending' && <button disabled={busy} onClick={() => void action({ action: 'payout_status', payoutId: p.id, status: 'processing' }, 'Payout marked processing.')} className="border px-3 py-2 text-[10px] uppercase">Processing</button>}
              {['pending', 'processing'].includes(p.status) && <button disabled={busy} onClick={() => void action({ action: 'payout_status', payoutId: p.id, status: 'paid' }, 'Payout marked paid.')} className="bg-[#173D32] text-white px-3 py-2 text-[10px] uppercase">Mark Paid</button>}
              {['pending', 'processing'].includes(p.status) && <button disabled={busy} onClick={() => void action({ action: 'payout_status', payoutId: p.id, status: 'rejected' }, 'Payout rejected.')} className="border border-red-200 text-red-700 px-3 py-2 text-[10px] uppercase">Reject</button>}
            </div>
          </article>;
        })}
      </section>
    </div>
  );
}
