'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import AddressForm from '@/components/AddressForm';
import { readCart, writeCart } from '@/lib/cart';
import { getRef } from '@/lib/ref';
export default function Checkout() {
  const { user, loading } = useAuth(); const r = useRouter();
  const [addrs, setAddrs] = useState<any[]>([]); const [ready, setReady] = useState(false); const [addr, setAddr] = useState(''); const [method, setMethod] = useState<'razorpay' | 'cod'>('cod');
  const [coupon, setCoupon] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [adding, setAdding] = useState(false);
  const loadAddrs = useCallback(async () => {
    if (!user) return; const s = await getDocs(collection(db, 'users', user.uid, 'addresses'));
    const l = s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => Number(b.isDefault) - Number(a.isDefault)); setAddrs(l); setAddr((c) => (l.some((x) => x.id === c) ? c : l[0]?.id || '')); setReady(true);
  }, [user]);
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/checkout'); else loadAddrs(); }, [loading, user, loadAddrs, r]);
  if (loading || !user || !ready) return <p className="p-10">Loading…</p>;
  async function place() {
    setErr(''); const items = readCart(); if (!items.length) return setErr('Cart is empty'); if (!addr) return setErr('Delivery address select kar'); setBusy(true);
    try {
      const token = await user!.getIdToken();
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ items, addressId: addr, method, coupon: coupon || undefined, ref: getRef() }) });
      const d = await res.json(); if (!res.ok) throw new Error(d.error || 'Could not place order');
      if (method === 'cod') { writeCart([]); return r.replace(`/track/${d.orderId}`); }
      const rz = new (window as any).Razorpay({ key: d.keyId, amount: d.amount, currency: 'INR', name: 'OH LA FAIRY', order_id: d.razorpayOrderId,
        handler: async (resp: any) => {
          const v = await fetch('/api/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify(resp) });
          if (v.ok) { writeCart([]); r.replace(`/track/${d.orderId}`); } else { setErr('Payment verify nahi hua. Paise kate hon to automatically refund ho jayenge.'); setBusy(false); }
        }, modal: { ondismiss: () => setBusy(false) } });
      rz.open();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-8"><Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <h1 className="font-display text-3xl tracking-widest">Checkout</h1>
      <section className="space-y-3"><h2 className="font-display text-xl">Delivery Address</h2>
        {addrs.map((a) => (<label key={a.id} className={`flex gap-3 border p-3 text-sm cursor-pointer ${addr === a.id ? 'border-ink' : 'border-silver'}`}><input type="radio" checked={addr === a.id} onChange={() => setAddr(a.id)} />
          <span><b>{a.fullName}</b> · {a.mobile}{a.isDefault && <span className="ml-2 text-[10px] bg-ink text-ivory px-1.5 py-0.5">DEFAULT</span>}<br />{a.house}, {a.street}, {a.city} {a.pincode}</span></label>))}
        {(adding || !addrs.length) ? <div className="border border-dashed border-silver p-3"><AddressForm onSaved={() => { setAdding(false); loadAddrs(); }} /></div>
          : <button className="underline text-sm" onClick={() => setAdding(true)}>+ Add new address</button>}</section>
      <section className="space-y-2"><h2 className="font-display text-xl">Payment</h2>
        <label className="flex gap-2 text-sm"><input type="radio" checked={method === 'razorpay'} onChange={() => setMethod('razorpay')} />UPI / Cards / Net Banking (Razorpay)</label>
        <label className="flex gap-2 text-sm"><input type="radio" checked={method === 'cod'} onChange={() => setMethod('cod')} />Cash on Delivery</label></section>
      <input className="input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
      {err && <p className="text-sm text-red-700">{err}</p>}
      <button disabled={busy || !addr} onClick={place} className="btn w-full">{busy ? 'Please wait…' : 'Place Order'}</button>
      <p className="text-xs text-neutral-500">Order place hote hi seller ko message jata hai. Seller confirm karega tab aage ka process chalu hoga. Final amount (shipping, COD charge, discount) server pe calculate hota hai.</p>
    </div>
  );
}
