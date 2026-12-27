'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth(); const r = useRouter(); const [pending, setPending] = useState(0); const [help, setHelp] = useState(0);
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/admin'); else if (!loading && user && !role) r.replace('/'); }, [loading, user, role, r]);
  useEffect(() => {
    if (role !== 'owner' && role !== 'order_manager') return;
    const a = onSnapshot(query(collection(db, 'orders'), where('status', '==', 'pending_approval')), (s) => setPending(s.size), () => {});
    const b = onSnapshot(collection(db, 'support'), (s) => setHelp(s.docs.reduce((t, d) => t + Number(d.data().unreadAdmin || 0), 0)), () => {});
    return () => { a(); b(); };
  }, [role]);
  useEffect(() => { const n = pending + help; document.title = n ? `(${n}) Admin — OH LA FAIRY` : 'Admin — OH LA FAIRY'; }, [pending, help]);
  if (loading || !user || !role) return <p className="p-10 text-sm">Checking access…</p>;
  const can = (...x: string[]) => role === 'owner' || x.includes(role);
  const Dot = ({ n }: { n: number }) => n > 0 ? <span className="ml-2 bg-accent text-ivory text-[10px] px-1.5 py-0.5 rounded-full">{n}</span> : null;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 grid md:grid-cols-[200px_1fr] gap-6">
      <aside className="text-sm flex md:block gap-4 flex-wrap md:space-y-3"><p className="uppercase tracking-widest text-xs text-neutral-500 w-full">{role.replace('_', ' ')}</p>
        <Link className="block" href="/admin">Dashboard</Link>
        {can('product_manager') && <Link className="block" href="/admin/products">Products</Link>}
        {can('order_manager') && <Link className="block" href="/admin/orders">Orders<Dot n={pending} /></Link>}
        {can('order_manager') && <Link className="block" href="/admin/help">Help<Dot n={help} /></Link>}
        {can('content_manager') && <Link className="block" href="/admin/site">Site & Settings</Link>}
        {role === 'owner' && <Link className="block" href="/admin/affiliates">Affiliates</Link>}
        {role === 'owner' && <Link className="block" href="/admin/team">Team & Access</Link>}</aside>
      <section className="min-w-0">
        {pending > 0 && <Link href="/admin/orders" className="block mb-4 bg-ink text-ivory px-3 py-2 text-xs">🔔 {pending} naya order — <u>Review</u></Link>}
        {children}</section>
    </div>
  );
}
