import Link from 'next/link';
import ReelsFeed from '@/components/ReelsFeed';
import { listProducts } from '@/lib/data';
export const metadata = { title: 'Reels — OH LA FAIRY' };
export const dynamic = 'force-dynamic';
export default async function Reels() {
  const items = (await listProducts({ max: 100 })).filter((p) => p.videoUrl).map((p) => ({ id: p.id, name: p.name, slug: p.slug, price: p.price, mrp: p.mrp, videoUrl: p.videoUrl as string, image: p.images[0] }));
  if (!items.length) return <div className="p-16 text-center space-y-4"><p className="font-display text-2xl tracking-widest">Reels</p><p className="text-sm text-neutral-600">Abhi koi reel nahi hai. Jab products me video upload hoga, wo yahan reels ki tarah dikhenge.</p><Link href="/shop" className="btn">Shop</Link></div>;
  return <ReelsFeed items={items} />;
}
