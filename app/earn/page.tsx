
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import { inr } from '@/lib/site';
export default function Earn() {
  const { user, loading, refCode } = useAuth(); const [rows, setRows] = useState<any[]>([]); const [pct, setPct] = useState(5); const [upi, setUpi] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [c, h, u] = await Promise.all([getDocs(query(collection(db, 'commissions'), where('referrerId', '==', user.uid))), getDoc(doc(db, 'settings', 'home')), getDoc(doc(db, 'users', user.uid))]);
        setRows(c.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
        setPct(Number(h.data()?.affiliatePercent ?? 5)); setUpi(u.data()?.upiId || '');
      } catch (e: any) { setMsg(e.message); }
    })();
  }, [user]);
  if (loading) return <p className="p-10">Loading…</p>;
  if (!user) return <div className="p-16 text-center space-y-4"><p className="font-display text-2xl tracking-widest">Share & Earn</p><p className="text-sm text-neutral-600">Login kar, apni personal link le, aur har delivered order pe {pct}% commission kama.</p><Link href="/login?next=/earn" className="btn">Login</Link></div>;
  const link = typeof window !== 'undefined' ? `${location.origin}/?ref=${refCode}` : '';
  const sum = (s: string) => rows.filter((r) => r.status === s).reduce((a, r) => a + r.amount, 0);
  async function share() { try { if (navigator.share) await navigator.share({ title: 'OH LA FAIRY', text: 'Check out OH LA FAIRY — men’s fashion', url: link }); else { await navigator.clipboard.writeText(link); setMsg('Link copied ✓'); } } catch {} }
  async function saveUpi() { if (upi && !/^[\w.\-]{2,}@[\w]{2,}$/.test(upi.trim())) return setMsg('UPI ID sahi daal (jaise name@upi)'); await updateDoc(doc(db, 'users', user!.uid), { upiId: upi.trim() }); setMsg('UPI saved ✓'); }
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-8">
      <div><p className="text-[10px] tracking-[.4em] uppercase text-accent mb-2">Affiliate</p><h1 className="font-display text-3xl tracking-widest">Share & Earn</h1>
        <p className="text-sm text-neutral-600 mt-2">Teri personal link se koi order kare aur wo <b>deliver</b> ho jaye, to tujhe order value pe <b>{pct}%</b> commission. Payout seller UPI pe karega.</p></div>
      {msg && <p className="text-sm bg-white/60 border border-silver px-3 py-2">{msg}</p>}
      <div className="border border-ink p-4 space-y-3"><p className="text-xs uppercase tracking-widest text-neutral-500">Teri personal link</p>
        <p className="text-sm break-all font-mono">{link}</p>
        <div className="flex gap-3"><button className="btn !py-2" onClick={share}>Share</button><button className="btn-ghost !py-2" onClick={async () => { await navigator.clipboard.writeText(link); setMsg('Link copied ✓'); }}>Copy</button></div>
        <p className="text-xs text-neutral-500">Kisi bhi product page pe "Share this product" daba, to us product ki bhi tujhe-attached link banegi.</p></div>
      <div className="grid grid-cols-3 gap-3 text-center">{[['Pending', sum('pending')], ['Payable', sum('approved')], ['Paid', sum('paid')]].map(([k, v]) => <div key={k as string} className="border border-silver p-3"><p className="text-[10px] uppercase tracking-widest text-neutral-500">{k}</p><p className="text-lg mt-1">{inr(v as number)}</p></div>)}</div>
      <div className="space-y-2"><p className="text-xs uppercase tracking-widest">Payout UPI ID</p><div className="flex gap-2"><input className="input" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@upi" /><button className="btn !py-2" onClick={saveUpi}>Save</button></div></div>
      <div><h2 className="font-display text-xl mb-3">Teri earnings</h2>
        {rows.length ? rows.map((r) => <div key={r.id} className="flex justify-between border-b border-silver py-3 text-sm"><span>{r.orderNumber} · {inr(r.orderAmount)} order</span><span className="text-right"><b>{inr(r.amount)}</b><br /><span className="text-[10px] uppercase tracking-widest text-neutral-500">{r.status === 'pending' ? 'after delivery' : r.status === 'approved' ? 'payable' : r.status}</span></span></div>) : <p className="text-sm text-neutral-600">Abhi koi referral order nahi. Link share karna shuru kar!</p>}</div>
    </div>
  );
}
