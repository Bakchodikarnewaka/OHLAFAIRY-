import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import Reveal from '@/components/Reveal';
import { getCategories, getHome, listProducts } from '@/lib/data';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const [home, fresh, best, cats] = await Promise.all([getHome(), listProducts({ flag: 'isNew', max: 8 }), listProducts({ flag: 'isBestSeller', max: 8 }), getCategories()]);
  return (
    <>
      <section className="relative h-[88vh] min-h-[520px] bg-ink text-ivory flex items-end overflow-hidden">
        {home.heroVideoUrl ? <video className="absolute inset-0 h-full w-full object-cover opacity-75" src={home.heroVideoUrl} poster={home.heroPosterUrl || undefined} autoPlay muted loop playsInline preload="metadata" />
          : home.heroPosterUrl ? <img src={home.heroPosterUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75" /> : <div className="absolute inset-0 hero-shimmer" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="relative p-8 md:p-16 max-w-3xl">
          <p className="hero-in text-[11px] tracking-[.4em] uppercase text-silver">{home.heroSubtitle || 'Men’s Fashion'}</p>
          <h1 className="hero-in-2 font-display text-4xl md:text-7xl tracking-widest mt-3 leading-tight">{home.heroTitle || 'OH LA FAIRY'}</h1>
          <div className="hero-in-3"><Link href="/shop" className="btn mt-8 !bg-ivory !text-ink hover:!bg-silver">Shop Now</Link></div>
        </div>
      </section>
      <Grid title="New Arrivals" items={fresh} href="/shop?flag=isNew" />
      <Grid title="Best Sellers" items={best} href="/shop?flag=isBestSeller" />
      {cats.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 mt-20"><Reveal><h2 className="font-display text-2xl tracking-widest mb-6">Shop By Category</h2></Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{cats.map((c, i) => (
            <Reveal key={c.slug} delay={i * 60}><Link href={`/shop?cat=${c.slug}`} className="group relative aspect-square bg-silver/30 flex items-end p-4 overflow-hidden">
              {c.imageUrl && <img src={c.imageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
              <span className="relative bg-ivory px-3 py-1 text-xs uppercase tracking-widest">{c.name}</span></Link></Reveal>))}</div></section>)}
      {!fresh.length && !best.length && !cats.length && <p className="text-center text-neutral-500 mt-16 text-sm">Store is being set up — add products from /admin.</p>}
    </>
  );
}
function Grid({ title, items, href }: { title: string; items: any[]; href: string }) {
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 mt-20">
      <Reveal><div className="flex justify-between items-end mb-6"><h2 className="font-display text-2xl tracking-widest">{title}</h2><Link href={href} className="text-xs uppercase tracking-widest underline">View all</Link></div></Reveal>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">{items.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 80}><ProductCard p={p} /></Reveal>)}</div>
    </section>
  );
}
