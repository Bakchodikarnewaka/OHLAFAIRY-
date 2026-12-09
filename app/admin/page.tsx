'use client';
import { useEffect, useState } from 'react';
import { collection, getCountFromServer, getDocs, limit, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import { inr } from '@/lib/site';
export default function Dashboard() {
  const { role } = useAuth(); const [d, setD] = useState<any>(null); const [err, setErr] = useState('');
  useEffect(() => { (async () => {
    try {
      const out: any = { revenue: 0, today: 0, counts: {}, orders: 0, customers: '—', low: [], recent: [] };
      if (role === 'owner' || role === 'order_manager') {
        const o = (await getDocs(query(collection(db, 'orders'), limit(500)))).docs.map((x) => ({ id: x.id, ...(x.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        const t0 = new Date(); t0.setHours(0, 0, 0, 0); out.orders = o.length; out.recent = o.slice(0, 5);
        o.forEach((x) => { out.counts[x.status] = (out.counts[x.status] || 0) + 1; if (['paid', 'cod_collected'].includes(x.paymentStatus)) out.revenue += x.total; if (x.status !== 'cancelled' && (x.createdAt?.toMillis?.() ?? 0) >= t0.getTime()) out.today += x.total; });
        out.customers = (await getCountFromServer(collection(db, 'users'))).data().count;
      }
      if (role === 'owner' || role === 'product_manager') {
        (await getDocs(query(collection(db, 'products'), limit(300)))).docs.forEach((p) => (p.data().variants ?? []).forEach((v: any) => { if (v.stock <= 5) out.low.push({ name: p.data().name, ...v }); }));
        out.low.sort((a: any, b: any) => a.stock - b.stock);
      }
      setD(out);
    } catch (e: any) { setErr(e.message); }
  })(); }, [role]);
  if (err) return <p className="text-sm text-red-700">{err}</p>; if (!d) return <p className="text-sm">Loading…</p>;
  const cards: [string, any][] = [['Revenue', inr(d.revenue)], ["Today's sales", inr(d.today)], ['Orders', d.orders], ['Pending', d.counts.order_placed || 0], ['Delivered', d.counts.delivered || 0], ['Cancelled', d.counts.cancelled || 0], ['Customers', d.customers]];
  return (
    <div className="space-y-8"><h1 className="font-display text-3xl">Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{cards.map(([k, v]) => <div key={k} className="border border-silver p-4"><p className="text-xs uppercase tracking-widest text-neutral-500">{k}</p><p className="text-2xl mt-1">{v}</p></div>)}</div>
      <div><h2 className="font-display text-xl mb-3">Recent orders</h2>{d.recent.length ? d.recent.map((o: any) => <p key={o.id} className="text-sm">{o.orderNumber} · {inr(o.total)} · {String(o.status).replace(/_/g, ' ')}</p>) : <p className="text-sm text-neutral-600">No orders yet.</p>}</div>
      <div><h2 className="font-display text-xl mb-3">Low stock</h2>{d.low.length ? d.low.slice(0, 15).map((v: any, i: number) => <p key={i} className="text-sm">{v.name} · {v.color} {v.size} — <b>{v.stock}</b></p>) : <p className="text-sm text-neutral-600">All good.</p>}</div>
    </div>
  );
}
