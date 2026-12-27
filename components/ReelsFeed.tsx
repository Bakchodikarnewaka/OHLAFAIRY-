'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from './AuthProvider';
import { videoPoster, optimg } from '@/lib/media';
import { inr } from '@/lib/site';
export type ReelItem = { id: string; name: string; slug: string; price: number; mrp: number; videoUrl: string; image?: string };
export default function ReelsFeed({ items }: { items: ReelItem[] }) {
  const { refCode } = useAuth(); const [active, setActive] = useState(0); const [muted, setMuted] = useState(true); const box = useRef<HTMLDivElement>(null);
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  useEffect(() => {
    const el = box.current!; const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > 0.6) setActive(Number((e.target as HTMLElement).dataset.i)); }), { root: el, threshold: [0.6] });
    el.querySelectorAll('[data-i]').forEach((n) => io.observe(n)); return () => io.disconnect();
  }, [items.length]);
  return (
    <div ref={box} className="fixed inset-x-0 top-0 z-50 bg-black overflow-y-scroll snap-y snap-mandatory" style={{ bottom: 'calc(64px + env(safe-area-inset-bottom))' }}>
      {items.map((r, i) => <Reel key={r.id} r={r} i={i} active={active === i} near={Math.abs(active - i) <= 1} muted={muted} setMuted={setMuted} refCode={refCode} />)}
    </div>
  );
}
function Reel({ r, i, active, near, muted, setMuted, refCode }: { r: ReelItem; i: number; active: boolean; near: boolean; muted: boolean; setMuted: (v: boolean) => void; refCode: string | null }) {
  const v = useRef<HTMLVideoElement>(null); const poster = videoPoster(r.videoUrl) || (r.image ? optimg(r.image, 700) : undefined); const off = r.mrp > r.price ? Math.round(((r.mrp - r.price) / r.mrp) * 100) : 0;
  useEffect(() => { const el = v.current; if (!el) return; el.muted = muted; if (active) el.play().catch(() => {}); else el.pause(); }, [active, muted, near]);
  async function share(e: React.MouseEvent) {
    e.stopPropagation(); const url = `${location.origin}/product/${r.slug}${refCode ? `?ref=${refCode}` : ''}`;
    try { if (navigator.share) await navigator.share({ title: r.name, text: `${r.name} — OH LA FAIRY`, url }); else { await navigator.clipboard.writeText(url); window.alert('Link copied ✓'); } } catch (x: any) { if (x?.name !== 'AbortError') window.prompt('Copy this link', url); }
  }
  return (
    <section data-i={i} onClick={() => setMuted(!muted)} className="relative h-full w-full snap-start snap-always overflow-hidden bg-black">
      {near ? <video ref={v} src={r.videoUrl} poster={poster} loop playsInline muted={muted} preload={active ? 'auto' : 'metadata'} className="absolute inset-0 h-full w-full object-cover" />
        : poster && <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      {active && muted && <p className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 text-white text-[11px] px-3 py-1 rounded-full">🔇 Sound ke liye tap kar</p>}
      <div className="absolute right-3 bottom-24 flex flex-col gap-4 items-center text-white">
        <button onClick={share} aria-label="Share" className="h-12 w-12 rounded-full bg-black/50 backdrop-blur flex items-center justify-center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg></button>
        <span className="text-[10px] -mt-3">Share</span></div>
      <div className="absolute left-4 right-20 bottom-6 text-white space-y-2">
        <p className="font-display text-lg leading-tight">{r.name}</p>
        <p className="text-sm"><b>{inr(r.price)}</b> {off > 0 && <><s className="opacity-60 ml-1">{inr(r.mrp)}</s> <span className="text-accent ml-1">{off}% off</span></>}</p>
        <Link href={`/product/${r.slug}`} onClick={(e) => e.stopPropagation()} className="inline-block bg-ivory text-ink px-5 py-2 text-xs tracking-widest uppercase">Shop now</Link></div>
    </section>
  );
}
