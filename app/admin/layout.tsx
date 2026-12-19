'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth(); const r = useRouter();
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/admin'); else if (!loading && user && !role) r.replace('/'); }, [loading, user, role, r]);
  if (loading || !user || !role) return <p className="p-10 text-sm">Checking access…</p>;
  const can = (...x: string[]) => role === 'owner' || x.includes(role);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 grid md:grid-cols-[200px_1fr] gap-8">
      <aside className="text-sm flex md:block gap-4 flex-wrap md:space-y-3"><p className="uppercase tracking-widest text-xs text-neutral-500 w-full">{role.replace('_', ' ')}</p>
        <Link className="block" href="/admin">Dashboard</Link>
        {can('product_manager') && <Link className="block" href="/admin/products">Products</Link>}
        {can('order_manager') && <Link className="block" href="/admin/orders">Orders</Link>}
        {can('content_manager') && <Link className="block" href="/admin/site">Site & Settings</Link>}
        {role === 'owner' && <Link className="block" href="/admin/team">Team & Access</Link>}</aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
