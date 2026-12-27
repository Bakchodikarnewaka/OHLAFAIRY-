import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import Reveal from '@/components/Reveal';
import Tilt from '@/components/Tilt';
import Ring3D from '@/components/Ring3D';
import HeroFX, { ScrollBar } from '@/components/HeroFX';
import { getCategories, getHome, listProducts } from '@/lib/data';
import { optimg, videoPoster } from '@/lib/media';
export const dynamic = 'force-dynamic';
const WORDS = ['MEN’S FASHION', 'STREETWEAR', 'LUXURY', 'OH LA FAIRY', 'NEW DROPS'];
export default async function Home() {
  const [home, fresh, best, cats] = await Promise.all([getHome(), listProducts({ flag: 'isNew', max: 8 }), listProducts({ flag: 'isBestSeller', max: 8 }), getCategories()]);
  const showcase = [...fresh, ...best].filter((p, i, a) => p.images[0] && a.findIndex((x) => x.id === p.id) === i).slice(0, 8);
  const poster = home.heroPosterUrl || (home.heroVideoUrl ? videoPoster(home.heroVideoUrl) : '');
  return (
    <>
      <ScrollBar />
      <style>{`.fx-marquee{padding:8px 0}.fx-marquee-track span{font-size:clamp(.95rem,3.4vw,1.6rem)}`}</style>
      <section className="relative h-[56vh] min-h-[380px] md:h-[68vh] bg-ink text-ivory flex items-end overflow-hidden">
        {home.heroVideoUrl ? <video className="absolute inset-0 h-full w-full object-cover opacity-80" src={home.heroVideoUrl} poster={poster || undefined} autoPlay muted loop playsInline preload="metadata" />
          : poster ? <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" /> : <HeroFX />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent pointer-events-none" />
        <div className="relative p-6 md:p-14 max-w-4xl">
          <p className="hero-in text-[11px] tracking-[.4em] uppercase text-accent">{home.heroSubtitle || 'Men’s Fashion'}</p>
          <h1 className="hero-in-2 font-display text-4xl md:text-7xl tracking-widest mt-2 leading-[1.05]"><span className="fx-gold">{home.heroTitle || 'OH LA FAIRY'}</span></h1>
          <div className="hero-in-3 flex gap-3 flex-wrap mt-5">
            <Link href="/shop" className="btn btn-shine !bg-ivory !text-ink hover:!bg-accent hover:!text-ivory">Shop Now</Link>
            <Link href="/shop?flag=isNew" className="btn-ghost !border-ivory text-ivory hover:!bg-ivory hover:!text-ink">New Arrivals</Link>
          </div>
        </div>
        <div className="hero-in-3 absolute bottom-6 right-5 text-[10px] tracking-[.4em] text-silver fx-cue">SCROLL</div>
      </section>

      <div className="fx-marquee" aria-hidden><div className="fx-marquee-track">
        {[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => <span key={i}>{w} <em className="text-accent not-italic text-[.6em]">✦</em></span>)}</div></div>

      <Grid eyebrow="Just landed" title="New Arrivals" items={fresh} href="/shop?flag=isNew" />

      {showcase.length >= 3 && (
        <section className="mt-20 bg-ink text-ivory py-14"><Reveal><p className="text-center text-[10px] tracking-[.4em] uppercase text-accent mb-2">Interactive</p>
          <h2 className="font-display text-2xl tracking-widest text-center">3D Showcase</h2>
          <p className="text-center text-[10px] text-silver mt-2 tracking-[.3em] uppercase">Tap & hold to pause</p></Reveal>
          <Ring3D items={showcase.map((p) => ({ img: optimg(p.images[0], 500), href: `/product/${p.slug}`, name: p.name }))} /></section>)}

      {showcase.length >= 5 && (
        <section className="mx-auto max-w-7xl px-4 mt-20"><Reveal><p className="text-[10px] tracking-[.4em] uppercase text-accent mb-2">Editorial</p><h2 className="font-display text-2xl tracking-widest mb-6">The Lookbook</h2></Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[190px] md:auto-rows-[270px] gap-3">
            {showcase.slice(0, 5).map((p, i) => (
              <Reveal key={p.id} delay={i * 70} className={`h-full ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
                <Link href={`/product/${p.slug}`} className="group relative block h-full overflow-hidden bg-silver/30">
                  <img src={optimg(p.images[0], 900)} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 to-transparent text-ivory translate-y-2 group-hover:translate-y-0 transition duration-500">
                    <p className="text-sm">{p.name}</p><p className="text-xs text-accent">₹{p.price}</p></div></Link></Reveal>))}</div></section>)}

      <Grid eyebrow="Most loved" title="Best Sellers" items={best} href="/shop?flag=isBestSeller" />

      {cats.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 mt-20"><Reveal><p className="text-[10px] tracking-[.4em] uppercase text-accent mb-2">Browse</p><h2 className="font-display text-2xl tracking-widest mb-6">Shop By Category</h2></Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{cats.map((c, i) => (
            <Reveal key={c.slug} delay={i * 60}><Tilt><Link href={`/shop?cat=${c.slug}`} className="group relative aspect-square bg-silver/30 flex items-end p-4 overflow-hidden">
              {c.imageUrl && <img src={optimg(c.imageUrl, 600)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
              <span className="relative bg-ivory px-3 py-1 text-xs uppercase tracking-widest">{c.name}</span></Link></Tilt></Reveal>))}</div></section>)}

      <section className="mx-auto max-w-7xl px-4 mt-20 grid gap-6 md:grid-cols-3 text-center">
        {[['💵', 'Cash on Delivery', 'Pay when it reaches you'], ['📦', 'Live order tracking', 'Know exactly where your order is'], ['✨', 'New drops every week', 'Fresh styles, limited stock']].map(([i, t, s], k) => (
          <Reveal key={t} delay={k * 90}><div className="border border-silver/70 py-8 px-4"><div className="text-2xl">{i}</div><p className="font-display tracking-widest mt-3">{t}</p><p className="text-xs text-neutral-600 mt-1">{s}</p></div></Reveal>))}
      </section>
    </>
  );
}
function Grid({ eyebrow, title, items, href }: { eyebrow: string; title: string; items: any[]; href: string }) {
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 mt-20">
      <Reveal><div className="flex justify-between items-end mb-6"><div><p className="text-[10px] tracking-[.4em] uppercase text-accent mb-2">{eyebrow}</p><h2 className="font-display text-2xl tracking-widest">{title}</h2></div>
        <Link href={href} className="text-xs uppercase tracking-widest underline decoration-accent underline-offset-4">View all</Link></div></Reveal>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">{items.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 80}><Tilt><ProductCard p={p} /></Tilt></Reveal>)}</div>
    </section>
  );
}
