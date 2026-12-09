import { listProducts } from '@/lib/data';
export const dynamic = 'force-dynamic';
export default async function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'; const items = await listProducts({ max: 300 });
  return [{ url: base }, { url: `${base}/shop` }, ...items.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.createdAt ? new Date(p.createdAt) : undefined }))];
}
