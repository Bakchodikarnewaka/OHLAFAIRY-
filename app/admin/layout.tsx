'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth(); const r = useRouter(); const [pending, setPending] = useState(0);
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/admin'); else if (!loading && user && !role) r.replace('/'); }, [loading, user, role, r]);
  useEffect(() => {
    if (role !== 'owner' && role !== 'order_manager') return;
    return onSnapshot(query(collection(db, 'orders'), where('status', '==', 'pending_approval')), (s) => setPending(s.size), () => {});
  }, [role]);
  useEffect(() => { document.title = pending ? `(${pending}) New orders — OH LA FAIRY` : 'Admin — OH LA FAIRY'; }, [pending]);
  if (loading || !user || !role) return <p className="p-10 text-sm">Checking access…</p>;
  const can = (...x: string[]) => role === 'owner' || x.includes(role);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 grid md:grid-cols-[200px_1fr] gap-8">
      <aside className="text-sm flex md:block gap-4 flex-wrap md:space-y-3"><p className="uppercase tracking-widest text-xs text-neutral-500 w-full">{role.replace('_', ' ')}</p>
        <Link className="block" href="/admin">Dashboard</Link>
        {can('product_manager') && <Link className="block" href="/admin/products">Products</Link>}
        {can('order_manager') && <Link className="block" href="/admin/orders">Orders{pending > 0 && <span className="ml-2 bg-accent text-ivory text-[10px] px-1.5 py-0.5 rounded-full">{pending}</span>}</Link>}
        {can('content_manager') && <Link className="block" href="/admin/site">Site & Settings</Link>}
        {role === 'owner' && <Link className="block" href="/admin/affiliates">Affiliates</Link>}
        {role === 'owner' && <Link className="block" href="/admin/team">Team & Access</Link>}</aside>
      <section className="min-w-0">
        {pending > 0 && <Link href="/admin/orders" className="block mb-6 bg-ink text-ivory px-4 py-3 text-sm">🔔 {pending} naya order tera confirmation maang raha hai — <u>Review karo</u></Link>}
        {children}</section>
    </div>
  );
}
