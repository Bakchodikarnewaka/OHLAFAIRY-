// Public catalog reads (server components). Results are cached for 60s so pages don't hit Firestore on every visit.
import { unstable_cache } from 'next/cache';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from './firebase/client';

export type Variant = { id: string; size: string; color: string; stock: number; sku?: string };
export type Product = {
  id: string; name: string; slug: string; price: number; mrp: number; description?: string; fabric?: string; fitType?: string;
  categorySlug?: string; videoUrl?: string; model3dUrl?: string; images: string[]; variants: Variant[]; isNew?: boolean; isBestSeller?: boolean; isFeatured?: boolean;
  isVisible: boolean; tags?: string[]; seoTitle?: string; seoDescription?: string; createdAt: number;
};
const toProduct = (d: any): Product => {
  const x = d.data();
  return { ...x, id: d.id, images: x.images ?? [], variants: x.variants ?? [], createdAt: x.createdAt?.toMillis?.() ?? 0 } as Product;
};

// errors are thrown inside (so a failed read is never cached) and handled outside
const allProducts = unstable_cache(async () => {
  const s = await getDocs(query(collection(db, 'products'), where('isVisible', '==', true), limit(300)));
  return s.docs.map(toProduct);
}, ['olf-products-v1'], { revalidate: 60, tags: ['catalog'] });

const allCategories = unstable_cache(async () => {
  const s = await getDocs(collection(db, 'categories'));
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).filter((c: any) => c.isActive !== false).sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)) as { id: string; name: string; slug: string; imageUrl?: string }[];
}, ['olf-categories-v1'], { revalidate: 120, tags: ['catalog'] });

const homeSettings = unstable_cache(async () => {
  const s = await getDoc(doc(db, 'settings', 'home')); return (s.data() ?? {}) as any;
}, ['olf-home-v1'], { revalidate: 30, tags: ['catalog'] });

export async function listProducts(f: { flag?: 'isNew' | 'isBestSeller' | 'isFeatured'; cat?: string; q?: string; max?: number } = {}) {
  try {
    let r = [...(await allProducts())];
    if (f.flag) r = r.filter((p) => p[f.flag!]);
    if (f.cat) r = r.filter((p) => p.categorySlug === f.cat);
    if (f.q) { const q = f.q.toLowerCase(); r = r.filter((p) => p.name.toLowerCase().includes(q) || p.tags?.some((t) => t.toLowerCase().includes(q))); }
    r.sort((a, b) => b.createdAt - a.createdAt);
    return r.slice(0, f.max ?? 60);
  } catch (e) { console.error('listProducts', e); return [] as Product[]; }
}
export async function getProductBySlug(slug: string) {
  try {
    const hit = (await allProducts()).find((p) => p.slug === slug); if (hit) return hit;
    const s = await getDocs(query(collection(db, 'products'), where('slug', '==', slug), where('isVisible', '==', true), limit(1)));
    return s.empty ? null : toProduct(s.docs[0]);
  } catch { return null; }
}
export async function getCategories() { try { return await allCategories(); } catch { return []; } }
export async function getHome() { try { return await homeSettings(); } catch { return {} as any; } }
