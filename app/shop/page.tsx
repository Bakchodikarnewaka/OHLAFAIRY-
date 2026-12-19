import ProductCard from '@/components/ProductCard';
import Reveal from '@/components/Reveal';
import Tilt from '@/components/Tilt';
import { listProducts } from '@/lib/data';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop All — OH LA FAIRY' };
export default async function Shop({ searchParams }: { searchParams: { cat?: string; flag?: string; q?: string } }) {
  const flag = ['isNew', 'isBestSeller', 'isFeatured'].includes(searchParams.flag ?? '') ? (searchParams.flag as any) : undefined;
  const items = await listProducts({ cat: searchParams.cat, flag, q: searchParams.q });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-3xl tracking-widest mb-6">{searchParams.cat ? searchParams.cat.replace(/-/g, ' ') : 'Shop'}</h1>
      <form className="mb-8"><input name="q" defaultValue={searchParams.q} placeholder="Search products" className="input max-w-sm" /></form>
      {items.length ? <div className="grid grid-cols-2 md:grid-cols-4 gap-6">{items.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 70}><Tilt><ProductCard p={p} /></Tilt></Reveal>)}</div>
        : <p className="text-neutral-600">No products found.</p>}
    </div>
  );
}
