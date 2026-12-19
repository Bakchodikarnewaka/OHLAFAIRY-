'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { SITE } from '@/lib/site';
// Menu is rendered in a portal (outside the blurred header) so "fixed" really means full-screen.
export default function MobileNav({ cats }: { cats: { name: string; slug: string }[] }) {
  const [open, setOpen] = useState(false); const [mounted, setMounted] = useState(false); const path = usePathname();
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);
  const links = [{ n: 'Shop All', h: '/shop' }, { n: 'New Arrivals', h: '/shop?flag=isNew' }, ...cats.map((c) => ({ n: c.name, h: `/shop?cat=${c.slug}` })), { n: 'Cart', h: '/cart' }, { n: 'Account', h: '/account' }];
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(true)} className="text-xs uppercase tracking-widest" aria-label="Open menu">Menu</button>
      {mounted && createPortal(
        <div className={`fixed inset-0 z-[90] bg-ivory flex flex-col transition-all duration-500 ${open ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
          <div className="h-16 px-4 flex items-center justify-between border-b border-silver/60">
            <span className="font-display text-lg tracking-[0.3em]">{SITE.name}</span>
            <button onClick={() => setOpen(false)} className="text-xs uppercase tracking-widest" aria-label="Close menu">Close</button>
          </div>
          <nav className="flex-1 overflow-y-auto px-6 py-6">
            {links.map((l, i) => (
              <Link key={l.h + l.n} href={l.h} onClick={() => setOpen(false)} className="block py-4 border-b border-silver/50 font-display text-2xl tracking-widest text-ink transition-all duration-500"
                style={{ transitionDelay: `${open ? 80 + i * 45 : 0}ms`, opacity: open ? 1 : 0, transform: open ? 'none' : 'translateY(16px)' }}>{l.n}</Link>))}
          </nav>
          <p className="px-6 py-5 text-[10px] tracking-[.3em] uppercase text-neutral-500">{SITE.email}</p>
        </div>, document.body)}
    </div>
  );
}
