'use client';
import './fx.css';
import { useEffect, useRef } from 'react';

// Cinematic default hero: aurora lights + 3D gold floor + outlined type + film grain + pointer spotlight
export default function HeroFX() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
      el.style.setProperty('--px', String((e.clientX - r.left) / r.width - 0.5)); el.style.setProperty('--py', String((e.clientY - r.top) / r.height - 0.5));
    };
    const scroll = () => el.style.setProperty('--sy', String(Math.min(window.scrollY, 800)));
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('scroll', scroll, { passive: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('scroll', scroll); };
  }, []);
  return (
    <div ref={ref} className="fx-wrap" aria-hidden>
      <div className="fx-aurora"><i /><i /><i /></div>
      <div className="fx-floor" />
      <div className="fx-outline"><span>OH LA</span><span>FAIRY</span></div>
      <div className="fx-spot" />
      <div className="fx-grain" />
      <div className="fx-vignette" />
    </div>
  );
}

export function ScrollBar() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = () => { const h = document.documentElement.scrollHeight - window.innerHeight; if (ref.current) ref.current.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`; };
    f(); window.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f);
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); };
  }, []);
  return <div ref={ref} className="fx-bar" />;
}

