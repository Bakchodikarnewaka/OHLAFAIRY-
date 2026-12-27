'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import ReturnRequest from '@/components/ReturnRequest';
import { inr } from '@/lib/site';
const STAGES = ['pending_approval', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
const LABEL: Record<string, string> = { order_placed: 'Waiting for payment', pending_approval: 'Awaiting seller confirmation', confirmed: 'Confirmed', processing: 'Processing', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled', return_requested: 'Return requested', returned: 'Returned', refunded: 'Refunded' };
export default function Track() {
  const { id } = useParams<{ id: string }>(); const { user, loading } = useAuth(); const r = useRouter();
  const [o, setO] = useState<any>(null); const [state, setState] = useState<'load' | 'ok' | 'none'>('load');
  useEffect(() => {
    if (loading) return; if (!user) { r.replace(`/login?next=/track/${id}`); return; }
    return onSnapshot(doc(db, 'orders', id), (s) => { if (s.exists()) { setO({ id: s.id, ...s.data() }); setState('ok'); } else setState('none'); }, () => setState('none'));
  }, [loading, user, id, r]);
  if (state === 'load') return <p className="p-10">Loading…</p>;
  if (state === 'none' || !o) return <div className="p-16 text-center"><p>Order not found.</p><Link href="/account" className="btn mt-6">My Orders</Link></div>;
  const hist: any[] = [...(o.history ?? [])].sort((a, b) => b.at - a.at);
  const idx = STAGES.indexOf(o.status === 'order_placed' ? 'pending_approval' : o.status); const latest = hist[0]; const cour = hist.find((h) => h.awb || h.courier);
  const bad = ['cancelled', 'return_requested', 'returned', 'refunded'].includes(o.status);
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-8">
      <Link href="/account" className="text-xs uppercase tracking-widest underline">← My orders</Link>
      <div><p className="text-xs uppercase tracking-widest text-neutral-500">Order</p><h1 className="font-display text-3xl tracking-widest">{o.orderNumber}</h1>
        <p className="text-sm mt-1">{inr(o.total)} · {String(o.paymentMethod).toUpperCase()} · {String(o.paymentStatus).replace(/_/g, ' ')}</p></div>
      <div className="border border-silver p-5 bg-white/60">
        <p className="text-xs uppercase tracking-widest text-neutral-500">Current status</p>
        <p className="font-display text-2xl mt-1">{LABEL[o.status] ?? o.status}</p>
        {o.status === 'pending_approval' && <p className="text-sm text-neutral-600 mt-2">Seller aapka order dekh raha hai. Confirm hote hi yahan update aa jayega.</p>}
        {latest?.location && <p className="text-sm mt-1">📍 {latest.location}</p>}
        {latest?.note && <p className="text-sm text-neutral-600">{latest.note}</p>}
        {cour && <p className="text-sm mt-3">🚚 {cour.courier || 'Courier'}{cour.awb ? ` · AWB ${cour.awb}` : ''} {cour.url && <a href={cour.url} target="_blank" rel="noopener noreferrer" className="underline ml-2">Track on courier site</a>}</p>}
      </div>
      {!bad && idx >= 0 && (
        <div className="overflow-x-auto"><div className="flex min-w-[560px] items-start">{STAGES.map((s, i) => (
          <div key={s} className="flex-1 text-center">
            <div className="flex items-center"><div className={`h-px flex-1 ${i === 0 ? 'opacity-0' : i <= idx ? 'bg-ink' : 'bg-silver'}`} />
              <div className={`h-4 w-4 rounded-full border ${i < idx ? 'bg-ink border-ink' : i === idx ? 'bg-accent border-accent pulse' : 'border-silver bg-ivory'}`} />
              <div className={`h-px flex-1 ${i === STAGES.length - 1 ? 'opacity-0' : i < idx ? 'bg-ink' : 'bg-silver'}`} /></div>
            <p className={`text-[10px] uppercase tracking-wider mt-2 ${i <= idx ? 'text-ink' : 'text-neutral-400'}`}>{LABEL[s]}</p></div>))}</div></div>)}
      <div><h2 className="font-display text-xl mb-4">Tracking history</h2>
        <ol className="border-l border-silver ml-2 space-y-6">{hist.map((h, i) => (
          <li key={i} className="pl-5 relative"><span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ${i === 0 ? 'bg-accent pulse' : 'bg-ink'}`} />
            <p className="text-sm font-medium">{LABEL[h.status] ?? h.status}</p>
            {h.location && <p className="text-sm">📍 {h.location}</p>}{h.note && <p className="text-sm text-neutral-600">{h.note}</p>}
            <p className="text-xs text-neutral-500 mt-1">{new Date(h.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p></li>))}</ol></div>
      <ReturnRequest order={o} />
      <div className="text-sm border-t border-silver pt-5"><p className="uppercase text-xs tracking-widest text-neutral-500 mb-2">Items</p>
        {o.items?.map((i: any, k: number) => <p key={k}>{i.name} · {i.color} {i.size} × {i.qty}</p>)}
        <p className="uppercase text-xs tracking-widest text-neutral-500 mt-4 mb-1">Delivering to</p>
        <p>{o.address?.fullName}, {o.address?.house}, {o.address?.street}, {o.address?.city} {o.address?.pincode}</p></div>
    </div>
  );
}
