'use client';
import { useCallback, useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import Uploader from '@/components/Uploader';
import { inr } from '@/lib/site';
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, '');
const nice = (e: any) => (String(e?.message || e).includes('permissions')
  ? 'Permission denied. Check: (1) Firestore rules are published, (2) Firestore → admins → document ID = your UID with role = owner and active = true.' : String(e?.message || e));
export default function Products() {
  const [prods, setProds] = useState<any[]>([]); const [cats, setCats] = useState<any[]>([]); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [images, setImages] = useState<string[]>([]); const [video, setVideo] = useState(''); const [model, setModel] = useState('');
  const note = (m: string) => { setMsg(m); if (m) window.alert(m); };
  const load = useCallback(async () => {
    const [p, c] = await Promise.all([getDocs(collection(db, 'products')), getDocs(collection(db, 'categories'))]);
    setProds(p.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))); setCats(c.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
  }, []);
  useEffect(() => { load().catch((e) => setMsg(nice(e))); }, [load]);
  async function addCat(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const slug = String(f.get('slug')).trim();
    if (!/^[a-z0-9-]+$/.test(slug)) return note('Category slug: lowercase letters, numbers, hyphen only');
    try { await setDoc(doc(db, 'categories', slug), { name: String(f.get('name')).trim(), slug, sortOrder: Number(f.get('sortOrder') || 0), isActive: true, imageUrl: String(f.get('imageUrl') || '') }); form.reset(); note('Category saved ✓'); load(); } catch (x) { note(nice(x)); }
  }
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const slug = String(f.get('slug')).trim();
    const mrp = Number(f.get('mrp')), price = Number(f.get('price')), stock = Number(f.get('stock'));
    if (!/^[a-z0-9-]+$/.test(slug)) return note('Slug: lowercase letters, numbers, hyphen only. Example: black-oversized-tee');
    if (!(price > 0) || price > mrp) return note('Selling price must be more than 0 and not above MRP');
    setBusy(true);
    try {
      if ((await getDoc(doc(db, 'products', slug))).exists()) throw new Error('A product with this slug already exists');
      const extra = String(f.get('imageUrl') || '').trim(); const imgs = extra ? [...images, extra] : images;
      const sizes = String(f.get('sizes')).split(',').map((s) => s.trim()).filter(Boolean), colors = String(f.get('colors')).split(',').map((s) => s.trim()).filter(Boolean);
      if (!sizes.length || !colors.length) throw new Error('Enter at least one size and one colour');
      const variants = colors.flatMap((c) => sizes.map((s) => ({ id: `${clean(c)}-${clean(s)}`, size: s, color: c, stock, sku: `${clean(slug)}-${clean(c)}-${clean(s)}` })));
      await setDoc(doc(db, 'products', slug), { name: String(f.get('name')).trim(), slug, description: String(f.get('description') || ''), fabric: String(f.get('fabric') || ''), fitType: String(f.get('fitType') || ''),
        categorySlug: String(f.get('categorySlug') || ''), mrp, price, images: imgs, videoUrl: video, model3dUrl: model, variants, tags: [], isVisible: true, isNew: true, isBestSeller: false, isFeatured: false, createdAt: serverTimestamp() });
      form.reset(); setImages([]); setVideo(''); setModel(''); note('Product added ✓'); load();
    } catch (x) { note(nice(x)); }
    setBusy(false);
  }
  const patch = async (id: string, data: any) => { try { await updateDoc(doc(db, 'products', id), data); load(); } catch (x) { note(nice(x)); } };
  async function remove(p: any) { if (confirm(`Delete "${p.name}"?`)) { try { await deleteDoc(doc(db, 'products', p.id)); load(); } catch (x) { note(nice(x)); } } }
  return (
    <div className="space-y-10"><h1 className="font-display text-3xl">Products</h1>{msg && <p className="text-sm">{msg}</p>}
      <details className="border border-silver p-4"><summary className="cursor-pointer text-sm uppercase tracking-widest">Categories ({cats.length})</summary>
        <form onSubmit={addCat} className="grid gap-3 md:grid-cols-4 mt-4"><input name="name" required placeholder="Name (T-Shirts)" className="input" /><input name="slug" required placeholder="slug (t-shirts)" className="input" />
          <input name="sortOrder" type="number" placeholder="Order" className="input" /><input name="imageUrl" placeholder="Image URL (optional)" className="input" /><button className="btn md:col-span-4">Add / Update Category</button></form>
        <div className="mt-4 flex flex-wrap gap-2">{cats.map((c) => <span key={c.id} className="border border-silver px-2 py-1 text-xs">{c.name} <button onClick={async () => { await deleteDoc(doc(db, 'categories', c.id)); load(); }} className="ml-1">✕</button></span>)}</div></details>
      <form onSubmit={create} className="grid gap-3 md:grid-cols-2 border border-silver p-4"><h2 className="font-display text-xl md:col-span-2">Add product</h2>
        <input name="name" required placeholder="Name" className="input" /><input name="slug" required placeholder="url-slug (e.g. black-tee)" className="input" />
        <input name="mrp" required type="number" min={1} placeholder="MRP" className="input" /><input name="price" required type="number" min={1} placeholder="Selling price" className="input" />
        <input name="sizes" required placeholder="Sizes: S,M,L,XL" className="input" /><input name="colors" required placeholder="Colours: Black,Ivory" className="input" />
        <input name="stock" required type="number" min={0} placeholder="Stock per size/colour" className="input" />
        <select name="categorySlug" className="input"><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <input name="fabric" placeholder="Fabric (100% cotton)" className="input" /><input name="fitType" placeholder="Fit (Regular / Oversized)" className="input" />
        <div className="md:col-span-2 space-y-3 border border-dashed border-silver p-3">
          <p className="text-xs uppercase tracking-widest">Media</p>
          <Uploader label="📷 Upload photos" accept="image/*" multiple onDone={(u) => setImages((i) => [...i, ...u])} />
          {images.length > 0 && <div className="flex gap-2 flex-wrap">{images.map((u) => <div key={u} className="relative"><img src={u} alt="" className="h-20 w-16 object-cover" />
            <button type="button" onClick={() => setImages(images.filter((x) => x !== u))} className="absolute -top-2 -right-2 bg-ink text-ivory h-5 w-5 text-xs rounded-full">✕</button></div>)}</div>}
          <Uploader label="🎬 Upload video" accept="video/*" onDone={(u) => setVideo(u[0])} />{video && <p className="text-xs">Video added ✓ <button type="button" className="underline ml-2" onClick={() => setVideo('')}>remove</button></p>}
          <Uploader label="🧊 Upload 3D model (.glb)" accept="*/*" onDone={(u) => setModel(u[0])} />{model && <p className="text-xs">3D model added ✓ <button type="button" className="underline ml-2" onClick={() => setModel('')}>remove</button></p>}
          <input name="imageUrl" placeholder="…or paste an image URL" className="input" />
        </div>
        <textarea name="description" placeholder="Description" className="input md:col-span-2" rows={3} />
        <button disabled={busy} className="btn md:col-span-2">{busy ? 'Saving…' : 'Add Product'}</button></form>
      <div>{prods.map((p) => <Row key={p.id} p={p} patch={patch} remove={remove} />)}{!prods.length && <p className="text-sm text-neutral-600">No products yet.</p>}</div>
    </div>
  );
}
function Row({ p, patch, remove }: any) {
  const [vs, setVs] = useState<any[]>(p.variants ?? []); const total = vs.reduce((s, v) => s + Number(v.stock || 0), 0);
  return (
    <details className="border-b border-silver py-3 text-sm"><summary className="cursor-pointer"><span>{p.name} · {inr(p.price)} · stock {total}{!p.isVisible && ' · HIDDEN'}</span></summary>
      <div className="mt-3 space-y-4">
        <div className="flex flex-wrap gap-4 text-xs">
          {([['isVisible', 'Visible'], ['isNew', 'New arrival'], ['isBestSeller', 'Best seller'], ['isFeatured', 'Featured']] as const).map(([k, l]) =>
            <label key={k}><input type="checkbox" checked={!!p[k]} onChange={(e) => patch(p.id, { [k]: e.target.checked })} /> {l}</label>)}</div>
        <div className="flex gap-2 flex-wrap">{(p.images ?? []).map((u: string) => <div key={u} className="relative"><img src={u} alt="" className="h-16 w-12 object-cover" />
          <button onClick={() => patch(p.id, { images: p.images.filter((x: string) => x !== u) })} className="absolute -top-2 -right-2 bg-ink text-ivory h-5 w-5 text-xs rounded-full">✕</button></div>)}</div>
        <div className="flex gap-3 flex-wrap">
          <Uploader label="+ Photos" accept="image/*" multiple onDone={(u) => patch(p.id, { images: [...(p.images ?? []), ...u] })} />
          <Uploader label={p.videoUrl ? 'Replace video' : '+ Video'} accept="video/*" onDone={(u) => patch(p.id, { videoUrl: u[0] })} />
          <Uploader label={p.model3dUrl ? 'Replace 3D' : '+ 3D model'} accept="*/*" onDone={(u) => patch(p.id, { model3dUrl: u[0] })} /></div>
        {(p.videoUrl || p.model3dUrl) && <p className="text-xs">{p.videoUrl && 'Video ✓ '}{p.model3dUrl && '3D ✓'} <button className="underline ml-2" onClick={() => patch(p.id, { videoUrl: '', model3dUrl: '' })}>remove both</button></p>}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">{vs.map((v, i) => <label key={v.id} className="text-xs">{v.color} {v.size}
          <input type="number" min={0} value={v.stock} onChange={(e) => setVs(vs.map((x, j) => (j === i ? { ...x, stock: Math.max(0, Number(e.target.value)) } : x)))} className="input" /></label>)}</div>
        <div className="flex gap-4"><button className="btn !py-2" onClick={() => patch(p.id, { variants: vs })}>Save stock</button><button className="underline" onClick={() => remove(p)}>Delete product</button></div>
      </div></details>
  );
}
