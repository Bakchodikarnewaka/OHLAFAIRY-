import Link from 'next/link';
import { inr } from '@/lib/site';
import { optimg } from '@/lib/media';
import ShareIcon from './ShareIcon';
import type { Product } from '@/lib/data';
export default function ProductCard({ p }: { p: Product }) {
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const sold = p.variants.length > 0 && p.variants.every((v) => v.stock < 1);
  return (
    <div className="group relative">
      <Link href={`/product/${p.slug}`} className="block">
        <div className="relative aspect-[3/4] bg-silver/20 overflow-hidden">
          {p.images[0] && <img src={optimg(p.images[0], 600)} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
          {p.images[1] && <img src={optimg(p.images[1], 600)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 group-hover:opacity-100" />}
          {sold && <span className="absolute top-2 left-2 bg-ink text-ivory text-[10px] tracking-widest px-2 py-1">SOLD OUT</span>}
        </div>
        <p className="mt-3 text-sm">{p.name}</p>
        <p className="text-sm"><b>{inr(p.price)}</b> {off > 0 && <><s className="text-neutral-500 ml-1">{inr(p.mrp)}</s> <span className="text-neutral-600">{off}% off</span></>}</p>
      </Link>
      <ShareIcon title={p.name} path={`/product/${p.slug}`} />
    </div>
  );
}
