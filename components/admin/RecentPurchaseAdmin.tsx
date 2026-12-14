'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminAuthGate } from '@/components/admin/AdminAuthGate';
import { CheckCircle2, Eye, EyeOff, Pencil, Plus, Save, ShieldCheck, Trash2, Upload, X } from 'lucide-react';

type Entry = { id: string; name: string; city: string; products: string[]; enabled: boolean; confirmed: boolean };
type Settings = { enabled: boolean; interval: number; duration: number };
type Auth = { token: string; email: string; mode: 'supabase' | 'preview' };

export default function RecentPurchaseAdmin() {
  const [auth, setAuth] = useState<Auth | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [settings, setSettings] = useState<Settings>({ enabled: false, interval: 18, duration: 8 });
  const [name, setName] = useState(''); const [city, setCity] = useState(''); const [products, setProducts] = useState('');
  const [importText, setImportText] = useState(''); const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false); const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState(''); const [editCity, setEditCity] = useState(''); const [editProducts, setEditProducts] = useState('');

  const api = useCallback(async (body?: unknown, method = 'GET') => {
    if (!auth) throw new Error('Admin session required.');
    const response = await fetch('/api/admin/purchase-notifications', {
      method, cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + auth.token },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Request failed.');
    return result;
  }, [auth]);

  const load = useCallback(async () => {
    if (!auth) return;
    setBusy(true);
    try {
      const result = await api();
      setEntries(result.entries || []);
      setSettings(result.settings || { enabled: false, interval: 18, duration: 8 });
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to load records.'); }
    finally { setBusy(false); }
  }, [api, auth]);
  useEffect(() => { void load(); }, [load]);

  const saveSettings = async () => {
    setBusy(true); setMessage('');
    try { await api({ action: 'settings', settings }, 'POST'); setSaved(true); setTimeout(() => setSaved(false), 1600); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to save settings.'); }
    finally { setBusy(false); }
  };
  const add = async () => {
    if (!name.trim() || !city.trim() || !products.trim()) return;
    setBusy(true);
    try {
      await api({ entry: { name: name.trim(), city: city.trim(), products: products.split(',').map(x => x.trim()).filter(Boolean), enabled: true, confirmed: false } }, 'POST');
      setName(''); setCity(''); setProducts(''); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to add record.'); }
    finally { setBusy(false); }
  };
  const importEntries = async () => {
    const rows = importText.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const parsed = rows.map(row => {
      const match = row.match(/^\s*\d+\.\s*(.+?)\s+from\s+(.+?)\s+recently bought\s+(.+?)\.?\s*$/i);
      return match ? { name: match[1].trim(), city: match[2].trim(), products: [match[3].trim().replace(/[.]$/, '')], enabled: true, confirmed: false } : null;
    }).filter((x): x is {name:string;city:string;products:string[];enabled:boolean;confirmed:boolean} => Boolean(x));
    if (!parsed.length) { setMessage('No matching records found.'); return; }
    setBusy(true);
    try {
      for (const entry of parsed) await api({ entry }, 'POST');
      setImportText(''); setMessage(parsed.length + ' records imported as pending.'); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Import failed.'); }
    finally { setBusy(false); }
  };
  const update = async (entry: Entry, patch: Partial<Entry>) => {
    setBusy(true);
    try { await api({ entry: { ...entry, ...patch } }, 'POST'); await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Update failed.'); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    setBusy(true);
    try { await api({ action: 'delete', id }, 'POST'); await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Delete failed.'); }
    finally { setBusy(false); }
  };
  const startEdit = (entry: Entry) => { setEditing(entry.id); setEditName(entry.name); setEditCity(entry.city); setEditProducts(entry.products.join(', ')); };
  const saveEdit = async (entry: Entry) => {
    await update(entry, { name: editName.trim(), city: editCity.trim(), products: editProducts.split(',').map(x => x.trim()).filter(Boolean) });
    setEditing(null);
  };
  const confirmedCount = useMemo(() => entries.filter(e => e.confirmed && e.enabled).length, [entries]);
  const pendingCount = useMemo(() => entries.filter(e => !e.confirmed).length, [entries]);

  if (!auth) return <AdminAuthGate onAuthenticated={setAuth}/>;
  return <main className="min-h-screen bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-8"><div className="mx-auto max-w-5xl">
    <a href="/admin" className="text-xs font-semibold uppercase tracking-widest text-[#65745f]">← Admin Dashboard</a>
    <header className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#7b866f]">GIRIDHAR FASHION</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Purchase Notifications</h1><p className="mt-2 max-w-2xl text-sm text-[#73766e]">Manage verified GIRIDHAR FASHION orders shown in the storefront.</p></div><span className="rounded-full bg-[#e7eee5] px-3 py-2 text-xs font-semibold text-[#2c5638]"><ShieldCheck className="mr-1 inline" size={14}/> Preview workspace</span></header>
    <section className="mt-7 grid gap-4 rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:grid-cols-3">
      <label className="flex items-center justify-between gap-3 text-sm font-medium">Notifications enabled <input type="checkbox" checked={settings.enabled} onChange={e=>setSettings(s=>({...s,enabled:e.target.checked}))} className="h-5 w-5 accent-[#254a32]"/></label>
      <label className="text-sm">Interval (seconds)<input type="number" min="10" max="120" value={settings.interval} onChange={e=>setSettings(s=>({...s,interval:Math.max(10,Math.min(120,Number(e.target.value)||18))}))} className="mt-2 w-full rounded-lg border border-[#ddd] p-2"/></label>
      <label className="text-sm">Visible duration (seconds)<input type="number" min="4" max="20" value={settings.duration} onChange={e=>setSettings(s=>({...s,duration:Math.max(4,Math.min(20,Number(e.target.value)||8))}))} className="mt-2 w-full rounded-lg border border-[#ddd] p-2"/></label>
      <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee] pt-4"><p className="text-xs text-[#777]">{confirmedCount} confirmed & enabled · {pendingCount} pending · shared across visitors.</p><button disabled={busy} onClick={saveSettings} className="rounded-xl bg-[#24452f] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save className="mr-2 inline" size={15}/>{saved?'Saved':'Save settings'}</button></div>
    </section>
    <section className="mt-6 rounded-2xl border border-[#e5e2d8] bg-white p-5"><h2 className="text-lg font-semibold">Bulk import customer list</h2><p className="mt-1 text-xs leading-5 text-[#777]">Imported entries remain pending and hidden until each order is checked and confirmed.</p><textarea value={importText} onChange={e=>setImportText(e.target.value)} rows={7} placeholder={'1. Customer Name from Dhaka recently bought a Hoodie.\n2. Another Customer from Chattogram recently bought a Shirt.'} className="mt-3 w-full rounded-lg border border-[#ddd] p-3 text-sm"/><div className="mt-3 flex flex-wrap items-center gap-3"><button disabled={busy} onClick={importEntries} className="rounded-xl border border-[#294b35] px-4 py-2 text-sm font-semibold text-[#294b35] disabled:opacity-60"><Upload className="mr-1 inline" size={15}/>Import records</button>{message&&<p className="text-xs text-[#596452]">{message}</p>}</div></section>
    <section className="mt-6 rounded-2xl border border-[#e5e2d8] bg-white p-5"><h2 className="text-lg font-semibold">Add a single order record</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Customer name" className="rounded-lg border p-3 text-sm"/><input value={city} onChange={e=>setCity(e.target.value)} placeholder="City" className="rounded-lg border p-3 text-sm"/><input value={products} onChange={e=>setProducts(e.target.value)} placeholder="Hoodie, Baggy Pants" className="rounded-lg border p-3 text-sm"/></div><button disabled={busy} onClick={add} className="mt-3 rounded-xl border border-[#294b35] px-4 py-2 text-sm font-semibold text-[#294b35] disabled:opacity-60"><Plus className="mr-1 inline" size={15}/>Add record</button></section>
    <section className="mt-6 space-y-3">{entries.map(entry=><article key={entry.id} className="rounded-2xl border border-[#e5e2d8] bg-white p-4">
      {editing===entry.id ? <div className="grid gap-2 sm:grid-cols-3"><input value={editName} onChange={e=>setEditName(e.target.value)} className="rounded-lg border p-2 text-sm" aria-label="Edit customer name"/><input value={editCity} onChange={e=>setEditCity(e.target.value)} className="rounded-lg border p-2 text-sm" aria-label="Edit city"/><input value={editProducts} onChange={e=>setEditProducts(e.target.value)} className="rounded-lg border p-2 text-sm" aria-label="Edit products"/><div className="flex gap-2 sm:col-span-3"><button onClick={()=>void saveEdit(entry)} className="rounded-lg bg-[#24452f] px-3 py-2 text-xs text-white"><Save className="mr-1 inline" size={13}/>Save</button><button onClick={()=>setEditing(null)} className="rounded-lg border px-3 py-2 text-xs"><X className="mr-1 inline" size={13}/>Cancel</button></div></div> : <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{entry.name} <span className="font-normal text-[#777]">· {entry.city}</span></p><p className="mt-1 text-sm text-[#5d665a]">{entry.products.join(' & ')}</p><p className="mt-2 text-xs">{entry.confirmed?<span className="text-green-700"><CheckCircle2 className="mr-1 inline" size={13}/>Confirmed</span>:<span className="text-amber-700">Pending confirmation — hidden from visitors</span>}</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>startEdit(entry)} className="rounded-lg border px-3 py-2 text-xs"><Pencil className="mr-1 inline" size={13}/>Edit</button><button onClick={()=>void update(entry,{confirmed:!entry.confirmed})} className="rounded-lg border px-3 py-2 text-xs">{entry.confirmed?'Unconfirm':'Confirm order'}</button><button onClick={()=>void update(entry,{enabled:!entry.enabled})} className="rounded-lg border px-3 py-2 text-xs">{entry.enabled?<><EyeOff className="mr-1 inline" size={13}/>Hide</>:<><Eye className="mr-1 inline" size={13}/>Show</>}</button><button onClick={()=>void remove(entry.id)} className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700"><Trash2 className="mr-1 inline" size={13}/>Delete</button></div></div>}
    </article>)}</section>
    {busy&&<p className="mt-4 text-xs text-[#777]">Saving…</p>}
    <p className="mt-8 rounded-xl bg-[#fff8e8] p-4 text-xs leading-5 text-[#80642e]">Only confirm an entry after matching it to an actual order. The notification feed displays confirmed and enabled entries only.</p>
  </div></main>;
}
