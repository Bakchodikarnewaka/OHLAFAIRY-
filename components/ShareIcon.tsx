'use client';
import { useState } from 'react';
import { useAuth } from './AuthProvider';
// Small share button on every product card. Uses the logged-in user's personal referral link.
export default function ShareIcon({ title, path }: { title: string; path: string }) {
  const { refCode } = useAuth(); const [done, setDone] = useState(false);
  async function share(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    const url = `${location.origin}${path}${refCode ? `?ref=${refCode}` : ''}`;
    try {
      if (navigator.share) await navigator.share({ title, text: `${title} — OH LA FAIRY`, url });
      else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1500); }
    } catch (x: any) { if (x?.name !== 'AbortError') window.prompt('Copy this link', url); }
  }
  return (
    <button onClick={share} aria-label="Share" className="absolute top-2 right-2 z-10 h-9 min-w-9 px-2 rounded-full bg-ivory/90 backdrop-blur flex items-center justify-center text-xs shadow">
      {done ? 'Copied ✓' : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>}
    </button>
  );
}
