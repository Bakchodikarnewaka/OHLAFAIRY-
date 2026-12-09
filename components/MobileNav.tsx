'use client';
import Link from 'next/link';
import { useState } from 'react';
export default function MobileNav({ cats }: { cats: { name: string; slug: string }[] }) {
  const [open, setOpen] = useState(false); const close = () => setOpen(false);
  const links = [{ n: 'Shop All', h: '/shop' }, { n: 'New Arrivals', h: '/shop?flag=isNew' }, ...cats.map((c) => ({ n: c.name, h: `/shop?cat=${c.slug}` })), { n: 'Cart', h: '/cart' }, { n: 'Account', h: '/account' }];
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(!open)} className="text-xs uppercase tracking-widest" aria-label="Menu">{open ? 'Close' : 'Menu'}</button>
      <div className={`fixed left-0 right-0 top-[88px] bottom-0 bg-ivory z-50 px-6 py-8 transition-all duration-500 ${open ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`}>
        {links.map((l, i) => <Link key={l.h + l.n} href={l.h} onClick={close} className="block py-3 border-b border-silver/50 font-display text-xl tracking-widest" style={{ transitionDelay: `${i * 30}ms` }}>{l.n}</Link>)}
      </div>
    </div>
  );
}
