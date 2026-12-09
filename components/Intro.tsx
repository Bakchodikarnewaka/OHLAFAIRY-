'use client';
import { useEffect, useState } from 'react';
import { SITE } from '@/lib/site';
export default function Intro() {
  const [out, setOut] = useState(false); const [gone, setGone] = useState(false);
  useEffect(() => {
    const d = document.documentElement;
    if (d.dataset.intro === 'seen') { setGone(true); return; }
    document.body.style.overflow = 'hidden';
    const t1 = setTimeout(() => setOut(true), 1700);
    const t2 = setTimeout(finish, 2650);
    function finish() { try { sessionStorage.setItem('olf_intro', '1'); } catch {} d.dataset.intro = 'seen'; document.body.style.overflow = ''; setGone(true); }
    (window as any).__olfSkip = () => { setOut(true); setTimeout(finish, 500); };
    return () => { clearTimeout(t1); clearTimeout(t2); document.body.style.overflow = ''; };
  }, []);
  if (gone) return null;
  const word = SITE.name.split('');
  return (
    <div className={`intro ${out ? 'out' : ''}`} onClick={() => (window as any).__olfSkip?.()} aria-hidden>
      {SITE.logo ? <img src={SITE.logo} alt="" className="intro-logo" />
        : <div className="intro-word">{word.map((c, i) => <span key={i} style={{ ['--i' as any]: i }}>{c === ' ' ? '\u00A0' : c}</span>)}</div>}
      <div className="intro-bar" />
      <div className="intro-sub">MEN’S FASHION</div>
    </div>
  );
}
