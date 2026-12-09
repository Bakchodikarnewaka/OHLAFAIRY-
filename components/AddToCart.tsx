'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { readCart, writeCart } from '@/lib/cart';
import type { Variant } from '@/lib/data';
export default function AddToCart({ productId, variants }: { productId: string; variants: Variant[] }) {
  const colors = [...new Set(variants.map((v) => v.color))];
  const [color, setColor] = useState(colors[0]); const [size, setSize] = useState(''); const [msg, setMsg] = useState(''); const r = useRouter();
  const sizes = variants.filter((v) => v.color === color); const sel = sizes.find((v) => v.size === size);
  function add() {
    if (!sel) return setMsg('Please select a size'); if (sel.stock < 1) return setMsg('Out of stock');
    const c = readCart(); const ex = c.find((x) => x.variantId === sel.id && x.productId === productId);
    if (ex) ex.qty = Math.min(ex.qty + 1, Math.min(10, sel.stock)); else c.push({ productId, variantId: sel.id, qty: 1 });
    writeCart(c); r.push('/cart');
  }
  return (
    <div className="mt-8 space-y-5">
      <div><p className="text-xs uppercase tracking-widest mb-2">Colour</p><div className="flex gap-2 flex-wrap">{colors.map((c) =>
        <button key={c} onClick={() => { setColor(c); setSize(''); }} className={`px-3 py-1 border text-sm transition ${c === color ? 'bg-ink text-ivory' : 'border-silver'}`}>{c}</button>)}</div></div>
      <div><p className="text-xs uppercase tracking-widest mb-2">Size</p><div className="flex gap-2 flex-wrap">{sizes.map((v) =>
        <button key={v.id} disabled={v.stock < 1} onClick={() => setSize(v.size)} className={`w-12 h-10 border text-sm transition disabled:line-through disabled:opacity-40 ${v.size === size ? 'bg-ink text-ivory' : 'border-silver'}`}>{v.size}</button>)}</div>
        {sel && sel.stock > 0 && sel.stock <= 5 && <p className="text-xs text-red-700 mt-2">Only {sel.stock} left</p>}</div>
      {msg && <p className="text-sm text-red-700">{msg}</p>}
      <button className="btn w-full" onClick={add}>Add to Cart</button>
    </div>
  );
}
