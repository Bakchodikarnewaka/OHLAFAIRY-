'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from './AuthProvider';
export default function ShareButton({ title, path }: { title: string; path: string }) {
  const { user, refCode } = useAuth(); const [msg, setMsg] = useState('');
  const url = () => `${location.origin}${path}${refCode ? `?ref=${refCode}` : ''}`;
  async function share() {
    try {
      if (navigator.share) { await navigator.share({ title, text: `${title} — OH LA FAIRY`, url: url() }); return; }
      await navigator.clipboard.writeText(url()); setMsg('Link copied ✓');
    } catch (e: any) { if (e?.name !== 'AbortError') window.prompt('Copy this link', url()); }
  }
  const wa = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${title} — OH LA FAIRY 🔥\nDekh yaar 👇\n${url()}`)}`, '_blank');
  return (
    <div className="mt-3">
      <div className="grid grid-cols-2 gap-2"><button onClick={share} className="btn-ghost !px-2">🔗 Share</button><button onClick={wa} className="btn-ghost !px-2">💬 WhatsApp</button></div>
      <p className="text-xs text-neutral-500 mt-2">{user ? <>Ye teri personal link hai (code: <b>{refCode}</b>). Isse order deliver hua to tujhe commission milega. <Link href="/account#earn" className="underline">Creator Earnings</Link></> : <><Link href="/login" className="underline">Login karke</Link> apni personal link bana aur kama.</>}</p>
      {msg && <p className="text-xs mt-1">{msg}</p>}
    </div>
  );
}
