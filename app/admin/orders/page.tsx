'use client';
import { useCallback, useEffect, useState } from 'react';
import { arrayUnion, collection, doc, getDocs, limit, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { inr } from '@/lib/site';
const STATUSES = ['order_placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'];
export default function Orders() {
  const [orders, setOrders] = useState<any[]>([]); const [f, setF] = useState(''); const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const s = await getDocs(query(collection(db, 'orders'), limit(300)));
    setOrders(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
  }, []);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);
  async function setStatus(o: any, status: string) {
    const data: any = { status, updatedAt: serverTimestamp(), history: arrayUnion({ status, at: Date.now() }) };
    if (status === 'delivered' && o.paymentMethod === 'cod') data.paymentStatus = 'cod_collected';
    try { await updateDoc(doc(db, 'orders', o.id), data); load(); } catch (e: any) { setMsg(e.message); }
  }
  const list = orders.filter((o) => (!f || o.status === f) && (!q || String(o.orderNumber).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="space-y-6"><h1 className="font-display text-3xl">Orders</h1>{msg && <p className="text-sm text-red-700">{msg}</p>}
      <div className="flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order #" className="input" />
        <select value={f} onChange={(e) => setF(e.target.value)} className="input"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
      {list.map((o) => (
        <div key={o.id} className="border border-silver p-3 text-sm flex flex-wrap justify-between gap-3 items-center">
          <div><b>{o.orderNumber}</b> · {inr(o.total)} · {String(o.paymentMethod).toUpperCase()} · {String(o.paymentStatus).replace(/_/g, ' ')}
            <p className="text-neutral-600">{o.address?.fullName}, {o.address?.city} {o.address?.pincode} · {o.address?.mobile}</p>
            <p className="text-neutral-600">{o.items?.map((i: any) => `${i.name} ${i.size}×${i.qty}`).join(', ')}</p></div>
          <select value={o.status} onChange={(e) => setStatus(o, e.target.value)} className="input !w-auto">{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select>
        </div>))}
      {!list.length && <p className="text-sm text-neutral-600">No orders.</p>}
    </div>
  );
}
