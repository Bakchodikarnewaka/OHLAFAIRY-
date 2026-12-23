import Link from 'next/link';
import { getCategories } from '@/lib/data';
import { SITE } from '@/lib/site';
import MobileNav from './MobileNav';
import HeaderIcons from './HeaderIcons';
export default async function Header() {
  const cats = await getCategories();
  const ann = `${SITE.announcement}  ·  `;
  return (
    <>
      <div className="bg-ink text-accent text-[10px] tracking-[.25em] py-2 overflow-hidden whitespace-nowrap">
        <div className="marquee">{[0, 1, 2, 3].map((i) => <span key={i} className="pr-8">{ann.repeat(2)}</span>)}</div>
      </div>
      <header className="sticky top-0 z-40 bg-ivory/90 backdrop-blur border-b border-silver/60">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="font-display text-lg md:text-xl tracking-[0.3em]">{SITE.logo ? <img src={SITE.logo} alt={SITE.name} className="h-8" /> : SITE.name}</Link>
          <nav className="hidden md:flex gap-6 text-xs uppercase tracking-widest">
            <Link href="/shop" className="hover:opacity-60 transition">Shop</Link>
            <Link href="/shop?flag=isNew" className="hover:opacity-60 transition">New</Link>
            {cats.slice(0, 6).map((c) => <Link key={c.slug} href={`/shop?cat=${c.slug}`} className="hover:opacity-60 transition">{c.name}</Link>)}
          </nav>
          <div className="flex items-center gap-5">
            <HeaderIcons />
            <Link href="/account" className="hidden md:block text-xs uppercase tracking-widest">Account</Link>
            <MobileNav cats={cats.map((c) => ({ name: c.name, slug: c.slug }))} />
          </div>
        </div>
      </header>
    </>
  );
}
