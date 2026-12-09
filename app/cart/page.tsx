'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { inr } from '@/lib/site';
import { readCart, writeCart } from '@/lib/cart';
export default function Cart() {
  const [rows, setRows] = useState<any[]>([]); const [loaded, setLoaded] = useState(false);
  async function load() {
    const cart = readCart(); if (!cart.length) { setRows([]); return setLoaded(true); }
    const ids = [...new Set(cart.map((c) => c.productId))];
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'products', id)).catch(() => null)));
    const map = new Map(snaps.filter((s) => s && s.exists()).map((s) => [s!.id, s!.data() as any]));
    setRows(cart.map((c) => { const p = map.get(c.productId); const v = p?.variants?.find((x: any) => x.id === c.variantId); return p && v && p.isVisible ? { ...c, p, v } : null; }).filter(Boolean));
    setLoaded(true);
  }
  useEffect(() => { load(); }, []);
  function setQty(r: any, qty: number) { writeCart(readCart().map((c) => (c.variantId === r.variantId && c.productId === r.productId ? { ...c, qty } : c)).filter((c) => c.qty > 0)); load(); }
  const total = rows.reduce((s, r) => s + r.qty * r.p.price, 0);
  if (!loaded) return <p className="p-10">Loading…</p>;
  if (!rows.length) return <div className="p-16 text-center"><p>Your cart is empty.</p><Link href="/shop" className="btn mt-6">Continue Shopping</Link></div>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10"><h1 className="font-display text-3xl tracking-widest mb-8">Cart</h1>
      {rows.map((r) => (
        <div key={r.productId + r.variantId} className="flex gap-4 items-center border-b border-silver py-4">
          {r.p.images?.[0] && <img src={r.p.images[0]} alt="" className="h-20 w-16 object-cover" />}
          <div className="flex-1"><Link href={`/product/${r.p.slug}`} className="font-medium">{r.p.name}</Link><p className="text-sm text-neutral-600">{r.v.color} · {r.v.size}</p>
            {r.v.stock < r.qty && <p className="text-xs text-red-700">Only {r.v.stock} in stock</p>}</div>
          <div className="flex items-center gap-3"><button onClick={() => setQty(r, r.qty - 1)} className="w-7 h-7 border border-silver">−</button><span>{r.qty}</span>
            <button disabled={r.qty >= Math.min(10, r.v.stock)} onClick={() => setQty(r, r.qty + 1)} className="w-7 h-7 border border-silver disabled:opacity-30">+</button></div>
          <span className="w-20 text-right text-sm">{inr(r.qty * r.p.price)}</span>
        </div>))}
      <p className="text-right mt-6 text-lg">Subtotal: <b>{inr(total)}</b></p>
      <p className="text-right text-xs text-neutral-500">Shipping, coupons and COD charges are calculated at checkout.</p>
      <div className="text-right mt-6"><Link href="/checkout" className="btn">Checkout</Link></div>
    </div>
  );
}
