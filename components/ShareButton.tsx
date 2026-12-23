'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from './AuthProvider';
export default function ShareButton({ title, path }: { title: string; path: string }) {
  const { user, refCode } = useAuth(); const [msg, setMsg] = useState('');
  async function share() {
    const url = `${location.origin}${path}${refCode ? `?ref=${refCode}` : ''}`;
    try {
      if (navigator.share) { await navigator.share({ title, text: `${title} — OH LA FAIRY`, url }); return; }
      await navigator.clipboard.writeText(url); setMsg('Link copied ✓');
    } catch (e: any) { if (e?.name !== 'AbortError') window.prompt('Copy this link', url); }
  }
  return (
    <div className="mt-3">
      <button onClick={share} className="btn-ghost w-full">🔗 Share this product</button>
      <p className="text-xs text-neutral-500 mt-2">{user ? 'Ye teri personal link hai: isse order aaya to tujhe commission milega.' : <><Link href="/login" className="underline">Login karke</Link> apni personal link bana aur kama.</>}</p>
      {msg && <p className="text-xs mt-1">{msg}</p>}
    </div>
  );
}
