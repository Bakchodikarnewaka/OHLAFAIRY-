'use client';
import { useCallback, useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, getStorageClient } from '@/lib/firebase/client';
import { inr } from '@/lib/site';
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, '');
export default function Products() {
  const [prods, setProds] = useState<any[]>([]); const [cats, setCats] = useState<any[]>([]); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [p, c] = await Promise.all([getDocs(collection(db, 'products')), getDocs(collection(db, 'categories'))]);
    setProds(p.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))); setCats(c.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
  }, []);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);
  async function addCat(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const name = String(f.get('name')).trim(); const slug = String(f.get('slug')).trim();
    if (!/^[a-z0-9-]+$/.test(slug)) return setMsg('Category slug: lowercase letters, numbers, hyphen');
    await setDoc(doc(db, 'categories', slug), { name, slug, sortOrder: Number(f.get('sortOrder') || 0), isActive: true, imageUrl: String(f.get('imageUrl') || '') }); (e.target as HTMLFormElement).reset(); load();
  }
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const slug = String(f.get('slug')).trim();
    const mrp = Number(f.get('mrp')), price = Number(f.get('price')), stock = Number(f.get('stock'));
    if (!/^[a-z0-9-]+$/.test(slug)) return setMsg('Slug: lowercase letters, numbers, hyphen only'); if (!(price > 0) || price > mrp) return setMsg('Price must be > 0 and not above MRP');
    if ((await getDoc(doc(db, 'products', slug))).exists()) return setMsg('A product with this slug already exists');
    setBusy(true); setMsg('Uploading…');
    try {
      const files = Array.from((form.elements.namedItem('images') as HTMLInputElement).files ?? []); const images: string[] = [];
      for (const file of files) { const r = ref(getStorageClient(), `products/${slug}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`); await uploadBytes(r, file); images.push(await getDownloadURL(r)); }
      const extra = String(f.get('imageUrl') || '').trim(); if (extra) images.push(extra);
      const sizes = String(f.get('sizes')).split(',').map((s) => s.trim()).filter(Boolean), colors = String(f.get('colors')).split(',').map((s) => s.trim()).filter(Boolean);
      const variants = colors.flatMap((c) => sizes.map((s) => ({ id: `${clean(c)}-${clean(s)}`, size: s, color: c, stock, sku: `${clean(slug)}-${clean(c)}-${clean(s)}` })));
      await setDoc(doc(db, 'products', slug), { name: String(f.get('name')).trim(), slug, description: String(f.get('description') || ''), fabric: String(f.get('fabric') || ''), fitType: String(f.get('fitType') || ''),
        categorySlug: String(f.get('categorySlug') || ''), mrp, price, images, variants, tags: [], isVisible: true, isNew: true, isBestSeller: false, isFeatured: false, createdAt: serverTimestamp() });
      form.reset(); setMsg('Product added ✓'); load();
    } catch (x: any) { setMsg(x.message); }
    setBusy(false);
  }
  const patch = async (id: string, data: any) => { await updateDoc(doc(db, 'products', id), data); load(); };
  async function saveStock(p: any, vs: any[]) { await patch(p.id, { variants: vs }); setMsg('Stock saved ✓'); }
  async function remove(p: any) { if (confirm(`Delete "${p.name}"?`)) { await deleteDoc(doc(db, 'products', p.id)); load(); } }
  return (
    <div className="space-y-10"><h1 className="font-display text-3xl">Products</h1>{msg && <p className="text-sm">{msg}</p>}
      <details className="border border-silver p-4"><summary className="cursor-pointer text-sm uppercase tracking-widest">Categories ({cats.length})</summary>
        <form onSubmit={addCat} className="grid gap-3 md:grid-cols-4 mt-4"><input name="name" required placeholder="Name (T-Shirts)" className="input" /><input name="slug" required placeholder="slug (t-shirts)" className="input" />
          <input name="sortOrder" type="number" placeholder="Order" className="input" /><input name="imageUrl" placeholder="Image URL (optional)" className="input" /><button className="btn md:col-span-4">Add / Update Category</button></form>
        <div className="mt-4 flex flex-wrap gap-2">{cats.map((c) => <span key={c.id} className="border border-silver px-2 py-1 text-xs">{c.name} <button onClick={async () => { await deleteDoc(doc(db, 'categories', c.id)); load(); }} className="ml-1">✕</button></span>)}</div></details>
      <form onSubmit={create} className="grid gap-3 md:grid-cols-2 border border-silver p-4"><h2 className="font-display text-xl md:col-span-2">Add product</h2>
        <input name="name" required placeholder="Name" className="input" /><input name="slug" required placeholder="url-slug (unique)" className="input" />
        <input name="mrp" required type="number" min={1} placeholder="MRP" className="input" /><input name="price" required type="number" min={1} placeholder="Selling price" className="input" />
        <input name="sizes" required placeholder="Sizes: S,M,L,XL" className="input" /><input name="colors" required placeholder="Colours: Black,Ivory" className="input" />
        <input name="stock" required type="number" min={0} placeholder="Stock per size/colour" className="input" />
        <select name="categorySlug" className="input"><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <input name="fabric" placeholder="Fabric (100% cotton)" className="input" /><input name="fitType" placeholder="Fit (Regular / Oversized)" className="input" />
        <label className="text-xs md:col-span-2">Images (select multiple)<input name="images" type="file" accept="image/*" multiple className="block mt-1 text-sm" /></label>
        <input name="imageUrl" placeholder="…or image URL" className="input md:col-span-2" /><textarea name="description" placeholder="Description" className="input md:col-span-2" rows={3} />
        <button disabled={busy} className="btn md:col-span-2">{busy ? 'Saving…' : 'Add Product'}</button></form>
      <div>{prods.map((p) => <Row key={p.id} p={p} patch={patch} saveStock={saveStock} remove={remove} />)}{!prods.length && <p className="text-sm text-neutral-600">No products yet.</p>}</div>
    </div>
  );
}
function Row({ p, patch, saveStock, remove }: any) {
  const [vs, setVs] = useState<any[]>(p.variants ?? []);
  const total = vs.reduce((s, v) => s + Number(v.stock || 0), 0);
  return (
    <details className="border-b border-silver py-3 text-sm"><summary className="cursor-pointer flex justify-between gap-2"><span>{p.name} · {inr(p.price)} · stock {total}{!p.isVisible && ' · HIDDEN'}</span></summary>
      <div className="mt-3 space-y-3">
        <div className="flex flex-wrap gap-4 text-xs">
          {([['isVisible', 'Visible'], ['isNew', 'New arrival'], ['isBestSeller', 'Best seller'], ['isFeatured', 'Featured']] as const).map(([k, l]) =>
            <label key={k}><input type="checkbox" checked={!!p[k]} onChange={(e) => patch(p.id, { [k]: e.target.checked })} /> {l}</label>)}</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">{vs.map((v, i) => <label key={v.id} className="text-xs">{v.color} {v.size}
          <input type="number" min={0} value={v.stock} onChange={(e) => setVs(vs.map((x, j) => (j === i ? { ...x, stock: Math.max(0, Number(e.target.value)) } : x)))} className="input" /></label>)}</div>
        <div className="flex gap-4"><button className="btn !py-2" onClick={() => saveStock(p, vs)}>Save stock</button><button className="underline" onClick={() => remove(p)}>Delete product</button></div>
      </div></details>
  );
}
