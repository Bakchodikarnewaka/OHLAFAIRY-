'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import { inr } from '@/lib/site';
const STATUSES = ['pending_approval', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'];
const L = (s: string) => String(s).replace(/_/g, ' ');
const hint = (code: number) => code === 404 ? ' → API file nahi mili: app/api/admin/action/route.ts aur lib/h-admin-action.tsx GitHub pe check kar' : code === 503 ? ' → Vercel me FIREBASE_SERVICE_ACCOUNT missing hai' : code === 403 ? ' → Firestore admins doc me role=owner aur active=true (boolean) check kar' : code === 401 ? ' → logout/login karke dobara try kar' : '';
export default function Orders() {
  const { user } = useAuth(); const [orders, setOrders] = useState<any[]>([]); const [f, setF] = useState(''); const [q, setQ] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => onSnapshot(query(collection(db, 'orders'), limit(300)),
    (s) => setOrders(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))), (e) => setMsg(e.message)), []);
  async function act(body: any, key: string) {
    setBusy(key); setToast({ ok: true, text: '⏳ Please wait…' });
    try {
      const res = await fetch('/api/admin/action', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${d.error || 'Server error'} (code ${res.status})${hint(res.status)}`);
      setToast({ ok: true, text: `✅ ${d.message || 'Done'}` }); return true;
    } catch (e: any) { setToast({ ok: false, text: `❌ ${e.message}` }); return false; } finally { setBusy(''); }
  }
  const reject = (o: any) => { const reason = window.prompt('Reject karne ka reason (customer ko dikhega):', 'Stock available nahi'); if (reason !== null) act({ type: 'order_reject', orderId: o.id, reason }, o.id); };
  async function post(e: React.FormEvent<HTMLFormElement>, o: any) {
    e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form); const g = (k: string) => String(fd.get(k) || '');
    if (await act({ type: 'order_update', orderId: o.id, status: g('status'), location: g('location'), note: g('note'), courier: g('courier'), awb: g('awb'), url: g('url') }, o.id)) form.reset();
  }
  const pending = orders.filter((o) => o.status === 'pending_approval');
  const printable = orders.filter((o) => ['confirmed', 'processing', 'packed'].includes(o.status));
  const list = orders.filter((o) => (!f || o.status === f) && (!q || String(o.orderNumber).toLowerCase().includes(q.toLowerCase())));
  const Items = ({ o }: { o: any }) => <p className="text-neutral-600">{o.items?.map((i: any) => `${i.name} ${i.color} ${i.size}×${i.qty}`).join(', ')}</p>;
  return (
    <div className="space-y-8"><h1 className="font-display text-3xl">Orders</h1>{msg && <p className="text-sm text-red-700">{msg}</p>}
      {toast && <div className={`sticky top-20 z-40 px-4 py-3 text-sm flex justify-between gap-3 shadow ${toast.ok ? 'bg-ink text-ivory' : 'bg-red-700 text-white'}`}><span>{toast.text}</span><button onClick={() => setToast(null)} aria-label="close">✕</button></div>}
      <section className="space-y-3"><h2 className="font-display text-xl">🔔 Needs your approval ({pending.length})</h2>
        {!pending.length && <p className="text-sm text-neutral-600">Koi naya order pending nahi.</p>}
        {pending.map((o) => (
          <div key={o.id} className="border-2 border-ink p-4 text-sm space-y-2">
            <div className="flex justify-between"><b>{o.orderNumber}</b><span>{inr(o.total)} · {o.paymentMethod === 'cod' ? 'COD (collect ' + inr(o.total) + ')' : 'PAID online'}</span></div>
            <Items o={o} /><p className="text-neutral-600">{o.address?.fullName} · {o.address?.mobile} · {o.address?.city} {o.address?.pincode}</p>
            {o.commission > 0 && <p className="text-xs text-accent">Referral commission: {inr(o.commission)}</p>}
            <div className="flex gap-3 pt-1"><button disabled={busy === o.id} className="btn !py-3 flex-1" onClick={() => act({ type: 'order_accept', orderId: o.id }, o.id)}>{busy === o.id ? 'Please wait…' : '✅ Accept'}</button>
              <button disabled={busy === o.id} className="btn-ghost !py-3 flex-1" onClick={() => reject(o)}>❌ Reject</button></div></div>))}</section>

      <section className="space-y-3"><div className="flex justify-between items-center flex-wrap gap-2"><h2 className="font-display text-xl">All orders</h2>
        {printable.length > 0 && <Link target="_blank" href={`/admin/label?ids=${printable.slice(0, 40).map((o) => o.id).join(',')}`} className="btn-ghost !py-2 !px-4">🖨 Print all labels ({Math.min(printable.length, 40)})</Link>}</div>
        <div className="flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order #" className="input" />
          <select value={f} onChange={(e) => setF(e.target.value)} className="input"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{L(s)}</option>)}</select></div>
        {list.map((o) => { const hist: any[] = [...(o.history ?? [])].sort((a, b) => b.at - a.at); const last = hist[0]; const c = hist.find((h) => h.awb || h.courier);
          return (
            <details key={o.id} className="border border-silver p-3 text-sm">
              <summary className="cursor-pointer"><b>{o.orderNumber}</b> · {inr(o.total)} · {String(o.paymentMethod).toUpperCase()} · {L(o.paymentStatus)} · <span className="uppercase text-xs tracking-widest">{L(o.status)}</span></summary>
              <div className="mt-3 space-y-3">
                <p className="text-neutral-600">{o.address?.fullName}, {o.address?.house}, {o.address?.street}, {o.address?.city} {o.address?.pincode} · {o.address?.mobile}</p><Items o={o} />
                {last && <p className="text-xs">Last update: {L(last.status)}{last.location ? ` · ${last.location}` : ''} · {new Date(last.at).toLocaleString('en-IN')}</p>}
                {!['pending_approval', 'cancelled', 'order_placed'].includes(o.status) && <Link target="_blank" href={`/admin/label?ids=${o.id}`} className="btn-ghost !py-2 !px-4 inline-block">🖨 Print shipping label</Link>}
                {o.status === 'pending_approval' ? <p className="text-xs">Pehle upar se Accept / Reject karo.</p> : !['cancelled', 'delivered'].includes(o.status) && (
                  <form key={o.id + o.status + hist.length} onSubmit={(e) => post(e, o)} className="grid gap-2 md:grid-cols-2 border-t border-silver pt-3">
                    <p className="md:col-span-2 text-xs uppercase tracking-widest">Post tracking update</p>
                    <select name="status" defaultValue={o.status} className="input">{STATUSES.filter((s) => s !== 'pending_approval').map((s) => <option key={s} value={s}>{L(s)}</option>)}</select>
                    <input name="location" placeholder="Location (e.g. Reached Mumbai hub)" className="input" />
                    <input name="note" placeholder="Note (optional)" className="input md:col-span-2" />
                    <input name="courier" defaultValue={c?.courier ?? ''} placeholder="Courier (Delhivery…)" className="input" /><input name="awb" defaultValue={c?.awb ?? ''} placeholder="AWB / tracking no." className="input" />
                    <input name="url" defaultValue={c?.url ?? ''} placeholder="Courier tracking link (optional)" className="input md:col-span-2" />
                    <button disabled={busy === o.id} className="btn md:col-span-2">Post update</button></form>)}
              </div></details>); })}
        {!list.length && <p className="text-sm text-neutral-600">No orders.</p>}</section>
    </div>
  );
}
