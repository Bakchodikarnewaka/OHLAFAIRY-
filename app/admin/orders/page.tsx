'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import { inr } from '@/lib/site';
const ALL = ['confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'return_requested', 'returned', 'refunded', 'cancelled'];
const L = (s: string) => String(s).replace(/_/g, ' ');
const TABS = [['new', 'New orders'], ['ready', 'Ready to ship'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['returns', 'Returns'], ['cancelled', 'Cancelled']] as const;
type Tab = (typeof TABS)[number][0];
// which tab an order belongs to. Failed / abandoned payments land in Cancelled so you still see them.
const tabOf = (o: any): Tab => o.status === 'pending_approval' ? 'new' : ['confirmed', 'processing', 'packed'].includes(o.status) ? 'ready' : ['shipped', 'out_for_delivery'].includes(o.status) ? 'shipped' : o.status === 'delivered' ? 'delivered' : ['return_requested', 'returned', 'refunded'].includes(o.status) ? 'returns' : 'cancelled';
const why = (o: any) => o.status === 'cancelled' ? (o.paymentStatus === 'failed' ? 'Payment failed' : 'Cancelled') : o.paymentStatus === 'failed' ? 'Payment failed' : 'Payment not completed';
const hint = (code: number) => code === 404 ? ' → API file nahi mili: app/api/admin/action/route.ts aur lib/h-admin-action.tsx GitHub pe check kar' : code === 503 ? ' → Vercel me FIREBASE_SERVICE_ACCOUNT missing hai' : code === 403 ? ' → Firestore admins doc me role=owner aur active=true (boolean) check kar' : code === 401 ? ' → logout/login karke dobara try kar' : '';
export default function Orders() {
  const { user } = useAuth(); const [orders, setOrders] = useState<any[]>([]); const [tab, setTab] = useState<Tab>('new'); const [q, setQ] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => onSnapshot(query(collection(db, 'orders'), limit(400)),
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
  const upd = (o: any, status: string, note: string) => act({ type: 'order_update', orderId: o.id, status, note }, o.id);
  const reject = (o: any) => { const reason = window.prompt('Reject karne ka reason (customer ko dikhega):', 'Stock available nahi'); if (reason !== null) act({ type: 'order_reject', orderId: o.id, reason }, o.id); };
  async function post(e: React.FormEvent<HTMLFormElement>, o: any) {
    e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form); const g = (k: string) => String(fd.get(k) || '');
    if (await act({ type: 'order_update', orderId: o.id, status: g('status'), location: g('location'), note: g('note'), courier: g('courier'), awb: g('awb'), url: g('url') }, o.id)) form.reset();
  }
  const counts = useMemo(() => { const c: Record<string, number> = {}; orders.forEach((o) => { const t = tabOf(o); c[t] = (c[t] || 0) + 1; }); return c; }, [orders]);
  const list = orders.filter((o) => tabOf(o) === tab && (!q || String(o.orderNumber).toLowerCase().includes(q.toLowerCase())));
  const labelLink = (ids: string[]) => `/admin/label?print=1&ids=${ids.join(',')}`;
  const Items = ({ o }: { o: any }) => <p className="text-neutral-600">{o.items?.map((i: any) => `${i.name} ${i.color} ${i.size}×${i.qty}`).join(', ')}</p>;
  const LabelBtn = ({ o }: { o: any }) => <Link target="_blank" href={labelLink([o.id])} className="btn-ghost !py-2 !px-4 inline-block">⬇ Label</Link>;
  return (
    <div className="space-y-5"><h1 className="font-display text-3xl">Orders</h1>{msg && <p className="text-sm text-red-700">{msg}</p>}
      {toast && <div className={`sticky top-20 z-40 px-4 py-3 text-sm flex justify-between gap-3 shadow ${toast.ok ? 'bg-ink text-ivory' : 'bg-red-700 text-white'}`}><span>{toast.text}</span><button onClick={() => setToast(null)} aria-label="close">✕</button></div>}
      <div className="flex gap-1 overflow-x-auto border-b border-silver -mx-1 px-1">{TABS.map(([k, l]) => (
        <button key={k} onClick={() => setTab(k)} className={`px-3 py-3 text-xs uppercase tracking-widest whitespace-nowrap border-b-2 transition ${tab === k ? 'border-ink text-ink' : 'border-transparent text-neutral-500'}`}>
          {l} <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${k === 'new' && counts.new ? 'bg-accent text-ivory' : 'bg-silver/40'}`}>{counts[k] || 0}</span></button>))}</div>
      <div className="flex gap-2 flex-wrap items-center"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order # search" className="input !w-auto flex-1" />
        {tab === 'ready' && list.length > 0 && <Link target="_blank" href={labelLink(list.slice(0, 40).map((o) => o.id))} className="btn-ghost !py-2 !px-4">⬇ All labels ({Math.min(list.length, 40)})</Link>}</div>
      {tab === 'cancelled' && <p className="text-xs text-neutral-600">Yahan cancel, payment fail aur adhoore (payment complete na hone wale) orders dikhte hain. Inka label bhi download hota hai.</p>}
      {!list.length && <p className="text-sm text-neutral-600">Is tab me koi order nahi.</p>}
      {list.map((o) => { const hist: any[] = [...(o.history ?? [])].sort((a, b) => b.at - a.at); const last = hist[0]; const c = hist.find((h) => h.awb || h.courier);
        return (
          <details key={o.id} open={tab === 'new'} className={`p-3 text-sm ${tab === 'new' ? 'border-2 border-ink' : 'border border-silver'}`}>
            <summary className="cursor-pointer"><b>{o.orderNumber}</b> · {inr(o.total)} · {String(o.paymentMethod).toUpperCase()} · {L(o.paymentStatus)}{tab === 'cancelled' && <span className="ml-2 text-[10px] uppercase tracking-widest bg-red-100 text-red-800 px-2 py-0.5">{why(o)}</span>}{tab === 'returns' && <span className="ml-2 text-[10px] uppercase tracking-widest bg-silver/50 px-2 py-0.5">{L(o.status)}</span>}</summary>
            <div className="mt-3 space-y-3">
              <p className="text-neutral-600">{o.address?.fullName}, {o.address?.house}, {o.address?.street}, {o.address?.city} {o.address?.pincode} · {o.address?.mobile}</p><Items o={o} />
              {o.commission > 0 && <p className="text-xs text-accent">Referral commission: {inr(o.commission)}</p>}
              {last && <p className="text-xs">Last: {L(last.status)}{last.location ? ` · ${last.location}` : ''}{last.note ? ` · ${last.note}` : ''} · {new Date(last.at).toLocaleString('en-IN')}</p>}

              {tab === 'new' && <div className="flex gap-3"><button disabled={busy === o.id} className="btn !py-3 flex-1" onClick={() => act({ type: 'order_accept', orderId: o.id }, o.id)}>{busy === o.id ? 'Please wait…' : '✅ Accept'}</button>
                <button disabled={busy === o.id} className="btn-ghost !py-3 flex-1" onClick={() => reject(o)}>❌ Reject</button></div>}

              {(tab === 'ready' || tab === 'shipped') && (
                <form key={o.id + o.status + hist.length} onSubmit={(e) => post(e, o)} className="grid gap-2 md:grid-cols-2 border-t border-silver pt-3">
                  <p className="md:col-span-2 text-xs uppercase tracking-widest">Post tracking update</p>
                  <select name="status" defaultValue={tab === 'ready' ? 'shipped' : 'out_for_delivery'} className="input">{ALL.filter((s) => s !== 'cancelled').map((s) => <option key={s} value={s}>{L(s)}</option>)}</select>
                  <input name="location" placeholder="Location (e.g. Reached Mumbai hub)" className="input" />
                  <input name="note" placeholder="Note (optional)" className="input md:col-span-2" />
                  <input name="courier" defaultValue={c?.courier ?? ''} placeholder="Courier (Delhivery…)" className="input" /><input name="awb" defaultValue={c?.awb ?? ''} placeholder="AWB / tracking no." className="input" />
                  <input name="url" defaultValue={c?.url ?? ''} placeholder="Courier tracking link (optional)" className="input md:col-span-2" />
                  <button disabled={busy === o.id} className="btn md:col-span-2">Post update</button></form>)}

              {tab === 'returns' && <div className="flex gap-3 flex-wrap">
                {o.status === 'return_requested' && <button disabled={busy === o.id} className="btn !py-2" onClick={() => upd(o, 'returned', 'Return received by seller')}>📦 Mark returned</button>}
                {o.status !== 'refunded' && <button disabled={busy === o.id} className="btn-ghost !py-2" onClick={() => upd(o, 'refunded', 'Refund processed')}>💸 Mark refunded</button>}</div>}

              {tab === 'cancelled' && o.status === 'order_placed' && <button disabled={busy === o.id} className="btn-ghost !py-2" onClick={() => upd(o, 'cancelled', 'Payment not completed')}>Cancel & stock wapas add kar</button>}

              <LabelBtn o={o} />
            </div></details>); })}
    </div>
  );
}
