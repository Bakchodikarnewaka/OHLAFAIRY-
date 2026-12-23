'use client';
import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, limit, onSnapshot, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import { inr } from '@/lib/site';
export default function Affiliates() {
  const { user, role } = useAuth(); const [rows, setRows] = useState<any[]>([]); const [people, setPeople] = useState<Record<string, any>>({}); const [msg, setMsg] = useState('');
  useEffect(() => { if (role !== 'owner') return; return onSnapshot(query(collection(db, 'commissions'), limit(500)), (s) => setRows(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))), (e) => setMsg(e.message)); }, [role]);
  useEffect(() => { (async () => { const ids = [...new Set(rows.map((r) => r.referrerId))].filter((id) => !people[id]);
    const got = await Promise.all(ids.map((id) => getDoc(doc(db, 'users', id)).then((s) => [id, s.data() ?? {}] as const).catch(() => [id, {}] as const)));
    if (got.length) setPeople((p) => ({ ...p, ...Object.fromEntries(got) })); })(); }, [rows]);
  const groups = useMemo(() => { const m: Record<string, any[]> = {}; rows.forEach((r) => (m[r.referrerId] ||= []).push(r)); return Object.entries(m); }, [rows]);
  if (role !== 'owner') return <p className="text-sm">Only the owner can see affiliates.</p>;
  async function paid(orderId: string) {
    if (!confirm('UPI se payout kar diya? Paid mark karna hai?')) return;
    const res = await fetch('/api/admin/action', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify({ type: 'commission_paid', orderId }) });
    const d = await res.json().catch(() => ({})); window.alert(res.ok ? d.message : d.error);
  }
  const sum = (a: any[], s: string) => a.filter((r) => r.status === s).reduce((t, r) => t + r.amount, 0);
  return (
    <div className="space-y-6"><h1 className="font-display text-3xl">Affiliates</h1>{msg && <p className="text-sm text-red-700">{msg}</p>}
      <p className="text-sm text-neutral-600">Commission delivered order ke baad <b>Payable</b> ban jaata hai. Customer ke UPI pe paisa bhej ke "Mark paid" daba. Commission % Site & Settings me badal sakte ho.</p>
      {!groups.length && <p className="text-sm text-neutral-600">Abhi koi referral order nahi.</p>}
      {groups.map(([id, list]) => { const p = people[id] || {};
        return (
          <div key={id} className="border border-silver p-4 text-sm space-y-2">
            <div className="flex justify-between flex-wrap gap-2"><div><b>{p.fullName || id}</b><p className="text-neutral-600">{p.mobile && `+91 ${p.mobile} · `}UPI: <b>{p.upiId || 'not added'}</b></p></div>
              <p className="text-right">Pending {inr(sum(list, 'pending'))}<br /><b>Payable {inr(sum(list, 'approved'))}</b><br />Paid {inr(sum(list, 'paid'))}</p></div>
            {list.map((r) => <div key={r.id} className="flex justify-between items-center border-t border-silver pt-2"><span>{r.orderNumber} · {inr(r.orderAmount)} · {r.percent}%</span>
              <span className="flex items-center gap-3"><b>{inr(r.amount)}</b><span className="text-[10px] uppercase tracking-widest">{r.status}</span>{r.status === 'approved' && <button className="btn !py-1 !px-3" onClick={() => paid(r.id)}>Mark paid</button>}</span></div>)}
          </div>); })}
    </div>
  );
}
