'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { readCart } from '@/lib/cart';
const SearchIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
const BagIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
export default function HeaderIcons() {
  const r = useRouter(); const [n, setN] = useState(0); const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [mounted, setMounted] = useState(false); const inp = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setMounted(true); const f = () => setN(readCart().reduce((s, i) => s + i.qty, 0)); f();
    window.addEventListener('olf-cart', f); window.addEventListener('storage', f); return () => { window.removeEventListener('olf-cart', f); window.removeEventListener('storage', f); };
  }, []);
  useEffect(() => { if (open) setTimeout(() => inp.current?.focus(), 150); }, [open]);
  function go(e: React.FormEvent) { e.preventDefault(); if (!q.trim()) return; setOpen(false); r.push(`/shop?q=${encodeURIComponent(q.trim())}`); setQ(''); }
  return (
    <div className="flex items-center gap-4">
      <button aria-label="Search" onClick={() => setOpen(true)}><SearchIcon /></button>
      <Link href="/cart" aria-label="Cart" className="relative"><BagIcon />
        {n > 0 && <span className="absolute -top-2 -right-2 bg-accent text-ivory text-[10px] h-4 min-w-4 px-1 rounded-full flex items-center justify-center">{n}</span>}</Link>
      {mounted && createPortal(
        <div className={`fixed inset-0 z-[92] bg-ivory transition-all duration-300 ${open ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
          <form onSubmit={go} className="h-16 px-4 flex items-center gap-3 border-b border-silver/60">
            <SearchIcon /><input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jeans, hoodie, shirt…" className="flex-1 bg-transparent outline-none text-base" />
            <button type="button" onClick={() => setOpen(false)} className="text-xs uppercase tracking-widest">Close</button></form>
          <p className="px-4 pt-6 text-xs text-neutral-500">Type karke Enter daba.</p>
        </div>, document.body)}
    </div>
  );
}
