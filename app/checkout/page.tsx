'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import AddressForm from '@/components/AddressForm';
import { readCart, writeCart } from '@/lib/cart';
export default function Checkout() {
  const { user, loading } = useAuth(); const r = useRouter();
  const [addrs, setAddrs] = useState<any[]>([]); const [addr, setAddr] = useState(''); const [method, setMethod] = useState<'razorpay' | 'cod'>('cod');
  const [coupon, setCoupon] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const loadAddrs = useCallback(async () => {
    if (!user) return; const s = await getDocs(collection(db, 'users', user.uid, 'addresses'));
    const l = s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => Number(b.isDefault) - Number(a.isDefault)); setAddrs(l); setAddr((c) => c || l[0]?.id || '');
  }, [user]);
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/checkout'); else loadAddrs(); }, [loading, user, loadAddrs, r]);
  if (loading || !user) return <p className="p-10">Loading…</p>;
  async function place() {
    setErr(''); const items = readCart(); if (!items.length) return setErr('Cart is empty'); if (!addr) return setErr('Select a delivery address'); setBusy(true);
    try {
      const token = await user!.getIdToken();
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ items, addressId: addr, method, coupon: coupon || undefined }) });
      const d = await res.json(); if (!res.ok) throw new Error(d.error || 'Could not place order');
      if (method === 'cod') { writeCart([]); return r.replace('/account'); }
      const rz = new (window as any).Razorpay({ key: d.keyId, amount: d.amount, currency: 'INR', name: 'OH LA FAIRY', order_id: d.razorpayOrderId,
        handler: async (resp: any) => {
          const v = await fetch('/api/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify(resp) });
          if (v.ok) { writeCart([]); r.replace('/account'); } else { setErr('Payment could not be verified. If money was deducted it will be refunded.'); setBusy(false); }
        }, modal: { ondismiss: () => setBusy(false) } });
      rz.open();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-8"><Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <h1 className="font-display text-3xl tracking-widest">Checkout</h1>
      <section className="space-y-3"><h2 className="font-display text-xl">Delivery Address</h2>
        {addrs.map((a) => (<label key={a.id} className="flex gap-3 border border-silver p-3 text-sm cursor-pointer"><input type="radio" checked={addr === a.id} onChange={() => setAddr(a.id)} />
          <span><b>{a.fullName}</b> · {a.mobile}<br />{a.house}, {a.street}, {a.city} {a.pincode}</span></label>))}
        <details><summary className="underline text-sm cursor-pointer">Add new address</summary><div className="mt-3"><AddressForm onSaved={loadAddrs} /></div></details></section>
      <section className="space-y-2"><h2 className="font-display text-xl">Payment</h2>
        <label className="flex gap-2 text-sm"><input type="radio" checked={method === 'razorpay'} onChange={() => setMethod('razorpay')} />UPI / Cards / Net Banking (Razorpay)</label>
        <label className="flex gap-2 text-sm"><input type="radio" checked={method === 'cod'} onChange={() => setMethod('cod')} />Cash on Delivery</label></section>
      <input className="input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
      {err && <p className="text-sm text-red-700">{err}</p>}
      <button disabled={busy} onClick={place} className="btn w-full">{busy ? 'Please wait…' : 'Place Order'}</button>
      <p className="text-xs text-neutral-500">Final amount (shipping, COD charge, discount) is calculated securely on the server.</p>
    </div>
  );
}
