'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const I = (d: string) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const ITEMS = [
  { h: '/', l: 'Home', i: I('M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10'), also: [] as string[] },
  { h: '/reels', l: 'Reels', i: I('M4 4h16v16H4zM10 8.5v7l6-3.5z'), also: [] as string[] },
  { h: '/account', l: 'Profile', i: I('M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z'), also: ['/earn', '/track', '/checkout'] },
];
export default function BottomNav() {
  const p = usePathname() || '/'; if (p.startsWith('/admin')) return null;
  return (
    <>
      <div className="md:hidden bg-ink" style={{ height: 'calc(64px + env(safe-area-inset-bottom))' }} />
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-[60] bg-ivory/95 backdrop-blur border-t border-silver/70 flex" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {ITEMS.map((t) => { const on = t.h === '/' ? p === '/' : [t.h, ...t.also].some((x) => p.startsWith(x));
          return <Link key={t.h} href={t.h} className={`flex-1 h-16 flex flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-widest transition ${on ? 'text-accent' : 'text-ink/70'}`}>{t.i}<span>{t.l}</span></Link>; })}
      </nav>
    </>
  );
}
