'use client';
import { useCallback, useEffect, useState } from 'react';
import { arrayUnion, collection, doc, getDocs, limit, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { inr } from '@/lib/site';
const STATUSES = ['order_placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'];
const L = (s: string) => s.replace(/_/g, ' ');
export default function Orders() {
  const [orders, setOrders] = useState<any[]>([]); const [f, setF] = useState(''); const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const s = await getDocs(query(collection(db, 'orders'), limit(300)));
    setOrders(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
  }, []);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);
  async function post(e: React.FormEvent<HTMLFormElement>, o: any) {
    e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form); const status = String(fd.get('status'));
    const entry: any = { status, at: Date.now() };
    for (const k of ['location', 'note', 'courier', 'awb', 'url']) { const v = String(fd.get(k) || '').trim(); if (v) entry[k] = v; }
    const data: any = { status, updatedAt: serverTimestamp(), history: arrayUnion(entry) };
    if (status === 'delivered' && o.paymentMethod === 'cod') data.paymentStatus = 'cod_collected';
    try { await updateDoc(doc(db, 'orders', o.id), data); form.reset(); window.alert('Update posted ✓ Customer ko live dikhega'); load(); } catch (x: any) { window.alert(x.message); }
  }
  const list = orders.filter((o) => (!f || o.status === f) && (!q || String(o.orderNumber).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="space-y-6"><h1 className="font-display text-3xl">Orders</h1>{msg && <p className="text-sm text-red-700">{msg}</p>}
      <div className="flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order #" className="input" />
        <select value={f} onChange={(e) => setF(e.target.value)} className="input"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{L(s)}</option>)}</select></div>
      {list.map((o) => { const hist: any[] = [...(o.history ?? [])].sort((a, b) => b.at - a.at); const last = hist[0]; const c = hist.find((h) => h.awb || h.courier);
        return (
          <details key={o.id} className="border border-silver p-3 text-sm">
            <summary className="cursor-pointer"><b>{o.orderNumber}</b> · {inr(o.total)} · {String(o.paymentMethod).toUpperCase()} · {L(o.paymentStatus)} · <span className="uppercase text-xs tracking-widest">{L(o.status)}</span></summary>
            <div className="mt-3 space-y-3">
              <p className="text-neutral-600">{o.address?.fullName}, {o.address?.house}, {o.address?.street}, {o.address?.city} {o.address?.pincode} · {o.address?.mobile}</p>
              <p className="text-neutral-600">{o.items?.map((i: any) => `${i.name} ${i.color} ${i.size}×${i.qty}`).join(', ')}</p>
              {last && <p className="text-xs">Last update: {L(last.status)}{last.location ? ` · ${last.location}` : ''} · {new Date(last.at).toLocaleString('en-IN')}</p>}
              <form key={o.id + o.status + hist.length} onSubmit={(e) => post(e, o)} className="grid gap-2 md:grid-cols-2 border-t border-silver pt-3">
                <p className="md:col-span-2 text-xs uppercase tracking-widest">Post tracking update</p>
                <select name="status" defaultValue={o.status} className="input">{STATUSES.map((s) => <option key={s} value={s}>{L(s)}</option>)}</select>
                <input name="location" placeholder="Location (e.g. Reached Mumbai hub)" className="input" />
                <input name="note" placeholder="Note (optional)" className="input md:col-span-2" />
                <input name="courier" defaultValue={c?.courier ?? ''} placeholder="Courier (Delhivery…)" className="input" />
                <input name="awb" defaultValue={c?.awb ?? ''} placeholder="AWB / tracking no." className="input" />
                <input name="url" defaultValue={c?.url ?? ''} placeholder="Courier tracking link (optional)" className="input md:col-span-2" />
                <button className="btn md:col-span-2">Post update</button></form>
            </div>
          </details>); })}
      {!list.length && <p className="text-sm text-neutral-600">No orders.</p>}
    </div>
  );
}
