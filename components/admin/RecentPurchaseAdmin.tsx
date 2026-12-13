'use client';

import { useEffect, useMemo, useState } from 'react';
import { AdminAuthGate } from '@/components/admin/AdminAuthGate';
import { CheckCircle2, Eye, EyeOff, Plus, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';

type Entry = { id: string; name: string; city: string; products: string[]; enabled: boolean; confirmed: boolean };
type Settings = { enabled: boolean; interval: number; duration: number; entries: Entry[] };
const KEY = 'gf-purchase-notifications-preview-v1';
const initial: Settings = { enabled: false, interval: 18, duration: 8, entries: [] };

export default function RecentPurchaseAdmin() {
  const [auth, setAuth] = useState<{token:string;email:string;mode:'supabase'|'preview'} | null>(null);
  const [data, setData] = useState<Settings>(initial);
  const [name, setName] = useState(''); const [city, setCity] = useState(''); const [products, setProducts] = useState('');
  const [importText, setImportText] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { try { const raw = localStorage.getItem(KEY); if (raw) setData(JSON.parse(raw)); } catch {} }, []);
  const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new Event('storage')); setSaved(true); setTimeout(()=>setSaved(false),1800); };
  const add = () => {
    if (!name.trim() || !city.trim() || !products.trim()) return;
    setData(d=>({...d,entries:[...d.entries,{id:crypto.randomUUID(),name:name.trim(),city:city.trim(),products:products.split(',').map(x=>x.trim()).filter(Boolean),enabled:true,confirmed:false}]}));
    setName(''); setCity(''); setProducts('');
  };
  const importEntries = () => {
    const rows = importText.split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
    const parsed: Entry[] = [];
    for (const row of rows) {
      const match = row.match(/^\\s*\\d+\\.\\s*(.+?)\\s+from\\s+(.+?)\\s+recently bought\\s+(.+?)\\.?\\s*$/i);
      if (!match) continue;
      parsed.push({id:crypto.randomUUID(),name:match[1].trim(),city:match[2].trim(),products:[match[3].trim().replace(/[.]$/,'')],enabled:true,confirmed:false});
    }
    if (!parsed.length) { setImportMessage('No matching records found. Paste the numbered customer list in the format shown.'); return; }
    setData(d=>({...d,entries:[...d.entries,...parsed]}));
    setImportMessage(parsed.length + ' records imported as pending. They remain hidden from visitors until each order is verified and confirmed.');
    setImportText('');
  };
  const update = (id:string, patch:Partial<Entry>) => setData(d=>({...d,entries:d.entries.map(e=>e.id===id?{...e,...patch}:e)}));
  const count = useMemo(()=>data.entries.filter(e=>e.confirmed && e.enabled).length,[data.entries]);
  const pending = useMemo(()=>data.entries.filter(e=>!e.confirmed).length,[data.entries]);
  if (!auth) return <AdminAuthGate onAuthenticated={setAuth}/>;
  return <main className="min-h-screen bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-8">
    <div className="mx-auto max-w-5xl">
      <a href="/admin" className="text-xs font-semibold uppercase tracking-widest text-[#65745f]">← Admin Dashboard</a>
      <header className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#7b866f]">GIRIDHAR FASHION</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Purchase Notifications</h1><p className="mt-2 max-w-2xl text-sm text-[#73766e]">Manage real, confirmed GIRIDHAR FASHION orders shown in the storefront.</p></div><span className="rounded-full bg-[#e7eee5] px-3 py-2 text-xs font-semibold text-[#2c5638]"><ShieldCheck className="mr-1 inline" size={14}/> Preview workspace</span></header>
      <section className="mt-7 grid gap-4 rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:grid-cols-3">
        <label className="flex items-center justify-between gap-3 text-sm font-medium">Notifications enabled <input type="checkbox" checked={data.enabled} onChange={e=>setData(d=>({...d,enabled:e.target.checked}))} className="h-5 w-5 accent-[#254a32]"/></label>
        <label className="text-sm">Interval (seconds)<input type="number" min="10" max="120" value={data.interval} onChange={e=>setData(d=>({...d,interval:Math.max(10,Number(e.target.value)||18)}))} className="mt-2 w-full rounded-lg border border-[#ddd] p-2"/></label>
        <label className="text-sm">Visible duration (seconds)<input type="number" min="4" max="20" value={data.duration} onChange={e=>setData(d=>({...d,duration:Math.max(4,Number(e.target.value)||8)}))} className="mt-2 w-full rounded-lg border border-[#ddd] p-2"/></label>
        <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee] pt-4"><p className="text-xs text-[#777]">{count} confirmed & enabled records can appear · {pending} pending records remain hidden.</p><button onClick={save} className="rounded-xl bg-[#24452f] px-5 py-2.5 text-sm font-semibold text-white"><Save className="mr-2 inline" size={15}/>{saved?'Saved':'Save settings'}</button></div>
      </section>
      <section className="mt-6 rounded-2xl border border-[#e5e2d8] bg-white p-5"><h2 className="text-lg font-semibold">Bulk import customer list</h2><p className="mt-1 text-xs leading-5 text-[#777]">Paste the numbered list (one customer per line). Imported records are marked pending and stay hidden from visitors until each matching GIRIDHAR order is verified and confirmed.</p><textarea value={importText} onChange={e=>setImportText(e.target.value)} rows={7} placeholder={'1. Customer Name from Dhaka recently bought a Hoodie.\n2. Another Customer from Chattogram recently bought a Shirt.'} className="mt-3 w-full rounded-lg border border-[#ddd] p-3 text-sm"/><div className="mt-3 flex flex-wrap items-center gap-3"><button onClick={importEntries} className="rounded-xl border border-[#294b35] px-4 py-2 text-sm font-semibold text-[#294b35]"><Upload className="mr-1 inline" size={15}/>Import records</button>{importMessage&&<p className="text-xs text-[#596452]">{importMessage}</p>}</div></section>
      <section className="mt-6 rounded-2xl border border-[#e5e2d8] bg-white p-5"><h2 className="text-lg font-semibold">Add a single order record</h2><p className="mt-1 text-xs text-[#777]">Only add a customer and products that match an actual GIRIDHAR FASHION order. Separate multiple products with commas.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Customer name" className="rounded-lg border p-3 text-sm"/><input value={city} onChange={e=>setCity(e.target.value)} placeholder="City" className="rounded-lg border p-3 text-sm"/><input value={products} onChange={e=>setProducts(e.target.value)} placeholder="Hoodie, Baggy Pants" className="rounded-lg border p-3 text-sm"/></div><button onClick={add} className="mt-3 rounded-xl border border-[#294b35] px-4 py-2 text-sm font-semibold text-[#294b35]"><Plus className="mr-1 inline" size={15}/>Add record</button>
      </section>
      <section className="mt-6 space-y-3">{data.entries.map(e=><article key={e.id} className="rounded-2xl border border-[#e5e2d8] bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{e.name} <span className="font-normal text-[#777]">· {e.city}</span></p><p className="mt-1 text-sm text-[#5d665a]">{e.products.join(' & ')}</p><p className="mt-2 text-xs">{e.confirmed?<span className="text-green-700"><CheckCircle2 className="mr-1 inline" size={13}/>Confirmed</span>:<span className="text-amber-700">Pending confirmation — hidden from visitors</span>}</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>update(e.id,{confirmed:!e.confirmed})} className="rounded-lg border px-3 py-2 text-xs">{e.confirmed?'Unconfirm':'Confirm order'}</button><button onClick={()=>update(e.id,{enabled:!e.enabled})} className="rounded-lg border px-3 py-2 text-xs">{e.enabled?<><EyeOff className="mr-1 inline" size={13}/>Hide</>:<><Eye className="mr-1 inline" size={13}/>Show</>}</button><button onClick={()=>setData(d=>({...d,entries:d.entries.filter(x=>x.id!==e.id)}))} className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700"><Trash2 className="mr-1 inline" size={13}/>Delete</button></div></div></article>)}</section>
      <p className="mt-8 rounded-xl bg-[#fff8e8] p-4 text-xs leading-5 text-[#80642e]">Preview note: settings are stored in this browser only. Shared production-grade storage and automatic order syncing are not connected in this isolated preview build.</p>
    </div>
  </main>;
}
