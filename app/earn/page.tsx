'use client';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import EarnPanel from '@/components/EarnPanel';
export default function Earn() {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-10">Loading…</p>;
  if (!user) return <div className="p-16 text-center space-y-4"><p className="font-display text-2xl tracking-widest">Creator Earnings</p><p className="text-sm text-neutral-600">Login kar, apna personal code le, aur har delivered order pe commission kama.</p><Link href="/login?next=/account%23earn" className="btn">Login</Link></div>;
  return <div className="mx-auto max-w-2xl px-4 py-10"><EarnPanel /></div>;
}
