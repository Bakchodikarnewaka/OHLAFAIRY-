'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const I = (d: string) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const ITEMS = [
  { h: '/', l: 'Home', i: I('M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10') },
  { h: '/shop', l: 'Shop', i: I('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z') },
  { h: '/earn', l: 'Earn', i: I('M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 1 1 0-5c2 0 4 2.5 4 5Zm0 0h4a2.5 2.5 0 1 0 0-5c-2 0-4 2.5-4 5Z') },
  { h: '/account', l: 'Account', i: I('M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z') },
];
export default function BottomNav() {
  const p = usePathname() || '/'; if (p.startsWith('/admin')) return null;
  return (
    <>
      <div className="md:hidden bg-ink" style={{ height: 'calc(64px + env(safe-area-inset-bottom))' }} />
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-[60] bg-ivory/95 backdrop-blur border-t border-silver/70 flex" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {ITEMS.map((t) => { const on = t.h === '/' ? p === '/' : p.startsWith(t.h);
          return <Link key={t.h} href={t.h} className={`flex-1 h-16 flex flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-widest transition ${on ? 'text-accent' : 'text-ink/70'}`}>{t.i}<span>{t.l}</span></Link>; })}
      </nav>
    </>
  );
}
