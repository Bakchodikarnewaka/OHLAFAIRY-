// Public catalog reads (server components).
// Cached 60s, and NEVER allowed to hang a page: every read has a timeout and falls back to the last good data.
import { unstable_cache } from 'next/cache';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from './firebase/client';
import { adminDb } from './firebase/admin';

export type Variant = { id: string; size: string; color: string; stock: number; sku?: string };
export type Product = {
  id: string; name: string; slug: string; price: number; mrp: number; description?: string; fabric?: string; fitType?: string;
  categorySlug?: string; videoUrl?: string; model3dUrl?: string; images: string[]; variants: Variant[]; isNew?: boolean; isBestSeller?: boolean; isFeatured?: boolean;
  isVisible: boolean; tags?: string[]; seoTitle?: string; seoDescription?: string; createdAt: number;
};
type Cat = { id: string; name: string; slug: string; imageUrl?: string };
const toProduct = (d: any): Product => {
  const x = d.data();
  return { ...x, id: d.id, images: x.images ?? [], variants: x.variants ?? [], createdAt: x.createdAt?.toMillis?.() ?? 0 } as Product;
};
const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

// 1st try: Admin SDK (fast + reliable on servers). 2nd try: normal SDK. Both limited to ~3.5s.
async function readProducts(): Promise<Product[]> {
  try { return (await withTimeout(adminDb().collection('products').where('isVisible', '==', true).limit(300).get(), 3500)).docs.map(toProduct); }
  catch (e) { console.error('products: admin read failed → client sdk', String(e)); }
  return (await withTimeout(getDocs(query(collection(db, 'products'), where('isVisible', '==', true), limit(300))), 3500)).docs.map(toProduct);
}
async function readCategories(): Promise<Cat[]> {
  let docs: any[];
  try { docs = (await withTimeout(adminDb().collection('categories').get(), 3000)).docs; }
  catch { docs = (await withTimeout(getDocs(collection(db, 'categories')), 3000)).docs; }
  return docs.map((d) => ({ id: d.id, ...(d.data() as any) })).filter((c: any) => c.isActive !== false).sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)) as Cat[];
}
async function readHome(): Promise<any> {
  try { return (await withTimeout(adminDb().doc('settings/home').get(), 3000)).data() ?? {}; }
  catch { return (await withTimeout(getDoc(doc(db, 'settings', 'home')), 3000)).data() ?? {}; }
}

// errors are thrown inside (so a failed read is never cached) and handled outside
const allProducts = unstable_cache(readProducts, ['olf-products-v2'], { revalidate: 60, tags: ['catalog'] });
const allCategories = unstable_cache(readCategories, ['olf-categories-v2'], { revalidate: 120, tags: ['catalog'] });
const homeSettings = unstable_cache(readHome, ['olf-home-v2'], { revalidate: 30, tags: ['catalog'] });
let lastP: Product[] = []; let lastC: Cat[] = []; let lastH: any = {}; // last good data kept in memory of the warm server

export async function listProducts(f: { flag?: 'isNew' | 'isBestSeller' | 'isFeatured'; cat?: string; q?: string; max?: number } = {}) {
  let r: Product[];
  try { r = [...(await allProducts())]; lastP = r; } catch (e) { console.error('listProducts', String(e)); r = [...lastP]; }
  if (f.flag) r = r.filter((p) => p[f.flag!]);
  if (f.cat) r = r.filter((p) => p.categorySlug === f.cat);
  if (f.q) { const q = f.q.toLowerCase(); r = r.filter((p) => p.name.toLowerCase().includes(q) || p.tags?.some((t) => t.toLowerCase().includes(q))); }
  r.sort((a, b) => b.createdAt - a.createdAt);
  return r.slice(0, f.max ?? 60);
}
export async function getProductBySlug(slug: string) {
  try {
    const hit = (await allProducts()).find((p) => p.slug === slug); if (hit) return hit;
    const s = await withTimeout(getDocs(query(collection(db, 'products'), where('slug', '==', slug), where('isVisible', '==', true), limit(1))), 3500);
    return s.empty ? null : toProduct(s.docs[0]);
  } catch { return lastP.find((p) => p.slug === slug) ?? null; }
}
export async function getCategories() { try { lastC = await allCategories(); return lastC; } catch { return lastC; } }
export async function getHome() { try { lastH = await homeSettings(); return lastH; } catch { return lastH; } }
