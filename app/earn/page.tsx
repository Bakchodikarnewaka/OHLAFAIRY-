'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import { inr } from '@/lib/site';
export default function Earn() {
  const { user, loading, refCode } = useAuth(); const [rows, setRows] = useState<any[]>([]); const [pct, setPct] = useState(5); const [friend, setFriend] = useState(0); const [clicks, setClicks] = useState<number | null>(null);
  const [upi, setUpi] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [c, h, u] = await Promise.all([getDocs(query(collection(db, 'commissions'), where('referrerId', '==', user.uid))), getDoc(doc(db, 'settings', 'home')), getDoc(doc(db, 'users', user.uid))]);
        setRows(c.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
        setPct(Number(h.data()?.affiliatePercent ?? 5)); setFriend(Number(h.data()?.friendDiscountPercent ?? 0)); setUpi(u.data()?.upiId || '');
      } catch (e: any) { setMsg(e.message); }
      try { const r = await fetch('/api/affiliate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` }, body: JSON.stringify({ action: 'code' }) }); if (r.ok) setClicks((await r.json()).clicks); } catch {}
    })();
  }, [user]);
  if (loading) return <p className="p-10">Loading…</p>;
  if (!user) return <div className="p-16 text-center space-y-4"><p className="font-display text-2xl tracking-widest">Share & Earn</p><p className="text-sm text-neutral-600">Login kar, apna personal code le, aur har delivered order pe {pct}% commission kama.</p><Link href="/login?next=/earn" className="btn">Login</Link></div>;
  const link = typeof window !== 'undefined' ? `${location.origin}/?ref=${refCode}` : '';
  const live = rows.filter((r) => r.status !== 'cancelled'); const sum = (s: string) => rows.filter((r) => r.status === s).reduce((a, r) => a + r.amount, 0);
  const text = `OH LA FAIRY — men's fashion 🔥${friend ? `\nMere link se pehle order pe ${friend}% off!` : ''}\nDekh yaar 👇\n${link}`;
  const say = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2500); };
  async function share() { try { if (navigator.share) await navigator.share({ title: 'OH LA FAIRY', text: text.replace(link, '').trim(), url: link }); else { await navigator.clipboard.writeText(link); say('Link copied ✓'); } } catch {} }
  async function saveUpi() { if (upi && !/^[\w.\-]{2,}@[\w]{2,}$/.test(upi.trim())) return say('UPI ID sahi daal (jaise name@upi)'); await updateDoc(doc(db, 'users', user!.uid), { upiId: upi.trim() }); say('UPI saved ✓'); }
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-8">
      <div><p className="text-[10px] tracking-[.4em] uppercase text-accent mb-2">Affiliate program</p><h1 className="font-display text-3xl tracking-widest">Share & Earn</h1>
        <p className="text-sm text-neutral-600 mt-2">Apna code share kar. Jo bhi tere link se order kare aur wo <b>deliver</b> ho jaye, tujhe order value ka <b>{pct}%</b> milta hai.{friend > 0 && <> Dost ko pehle order pe <b>{friend}% off</b>.</>}</p></div>
      {msg && <p className="text-sm bg-ink text-ivory px-3 py-2 sticky top-20 z-30">{msg}</p>}
      <div className="border border-ink p-5 space-y-4 bg-white/50">
        <div className="text-center"><p className="text-[10px] uppercase tracking-[.3em] text-neutral-500">Tera personal code</p><p className="font-display text-4xl tracking-[.2em] mt-2">{refCode}</p></div>
        <p className="text-xs break-all text-center text-neutral-600 font-mono">{link}</p>
        <div className="grid grid-cols-3 gap-2"><button className="btn !px-2 !py-3" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')}>WhatsApp</button><button className="btn-ghost !px-2 !py-3" onClick={share}>Share</button><button className="btn-ghost !px-2 !py-3" onClick={async () => { await navigator.clipboard.writeText(link); say('Link copied ✓'); }}>Copy</button></div>
        <p className="text-xs text-neutral-500 text-center">Kisi bhi product pe 🔗 share icon daba, to us product ki bhi teri personal link banti hai.</p></div>
      <div className="grid grid-cols-3 gap-3 text-center">{[['Link clicks', clicks ?? '—'], ['Orders', live.length], ['Pending', inr(sum('pending'))], ['Payable', inr(sum('approved'))], ['Paid', inr(sum('paid'))], ['Total earned', inr(sum('pending') + sum('approved') + sum('paid'))]].map(([k, v]) => <div key={k as string} className="border border-silver p-3"><p className="text-[10px] uppercase tracking-widest text-neutral-500">{k}</p><p className="text-lg mt-1">{v}</p></div>)}</div>
      <div className="grid gap-3 text-sm border border-silver p-4">{[['1', 'Code / link share kar'], ['2', 'Dost order kare, seller confirm karke ship kare'], ['3', 'Deliver hote hi commission "Payable" ban jata hai'], ['4', 'Seller tere UPI pe payout karta hai']].map(([n, t]) => <p key={n} className="flex gap-3"><span className="h-6 w-6 rounded-full bg-accent text-ivory flex items-center justify-center text-xs shrink-0">{n}</span>{t}</p>)}</div>
      <div className="space-y-2"><p className="text-xs uppercase tracking-widest">Payout UPI ID</p><div className="flex gap-2"><input className="input" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@upi" /><button className="btn !py-2" onClick={saveUpi}>Save</button></div></div>
      <div><h2 className="font-display text-xl mb-3">Teri earnings</h2>
        {rows.length ? rows.map((r) => <div key={r.id} className="flex justify-between border-b border-silver py-3 text-sm"><span>{r.orderNumber} · {inr(r.orderAmount)} order</span><span className="text-right"><b>{inr(r.amount)}</b><br /><span className="text-[10px] uppercase tracking-widest text-neutral-500">{r.status === 'pending' ? 'after delivery' : r.status === 'approved' ? 'payable' : r.status}</span></span></div>) : <p className="text-sm text-neutral-600">Abhi koi referral order nahi. Code share karna shuru kar!</p>}</div>
    </div>
  );
}
