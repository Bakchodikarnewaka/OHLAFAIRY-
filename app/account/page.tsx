'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, query, updateDoc, where, writeBatch } from 'firebase/firestore';
import Link from 'next/link';
import { db, getAuthClient } from '@/lib/firebase/client';
import { uploadToCloudinary } from '@/components/Uploader';
import { useAuth } from '@/components/AuthProvider';
import AddressForm from '@/components/AddressForm';
import { inr } from '@/lib/site';
const FLOW = ['order_placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
export default function Account() {
  const { user, loading } = useAuth(); const r = useRouter();
  const [profile, setProfile] = useState<any>({}); const [addrs, setAddrs] = useState<any[]>([]); const [orders, setOrders] = useState<any[]>([]); const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    if (!user) return;
    const [p, a, o] = await Promise.all([getDoc(doc(db, 'users', user.uid)), getDocs(collection(db, 'users', user.uid, 'addresses')), getDocs(query(collection(db, 'orders'), where('userId', '==', user.uid)))]);
    setProfile(p.data() ?? {}); setAddrs(a.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((x, y) => x.createdAt - y.createdAt));
    setOrders(o.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((x, y) => (y.createdAt?.toMillis?.() ?? 0) - (x.createdAt?.toMillis?.() ?? 0)));
  }, [user]);
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/account'); else load(); }, [loading, user, load, r]);
  if (loading || !user) return <p className="p-10">Loading…</p>;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const mobile = String(f.get('mobile') || '');
    if (mobile && !/^[6-9]\d{9}$/.test(mobile)) return setMsg('Invalid mobile number');
    await updateDoc(doc(db, 'users', user!.uid), { fullName: String(f.get('fullName') || '').trim(), mobile }); setMsg('Saved'); load();
  }
  async function photo(file?: File) {
    if (!file) return; if (!file.type.startsWith('image/') || file.size > 2_000_000) return setMsg('Image only, max 2 MB');
    try { setMsg('Uploading…'); const url = await uploadToCloudinary(file); await updateDoc(doc(db, 'users', user!.uid), { avatarUrl: url }); setMsg('Photo updated ✓'); load(); } catch (e: any) { setMsg(e.message); }
  }
  async function makeDefault(id: string) { const b = writeBatch(db); addrs.forEach((a) => b.update(doc(db, 'users', user!.uid, 'addresses', a.id), { isDefault: a.id === id })); await b.commit(); load(); }
  async function del(id: string) { await deleteDoc(doc(db, 'users', user!.uid, 'addresses', id)); load(); }
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-12">
      <h1 className="font-display text-3xl tracking-widest">My Account</h1>
      <section className="space-y-4"><h2 className="font-display text-xl">Profile</h2>
        <div className="flex items-center gap-4"><div className="h-16 w-16 rounded-full bg-silver/40 overflow-hidden">{profile.avatarUrl && <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />}</div>
          <input type="file" accept="image/*" onChange={(e) => photo(e.target.files?.[0])} className="text-sm" /></div>
        <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
          <input name="fullName" defaultValue={profile.fullName ?? ''} key={profile.fullName} placeholder="Full name" className="input" />
          <input value={profile.email ?? ''} disabled className="input opacity-60" />
          <input name="mobile" defaultValue={profile.mobile ?? ''} key={profile.mobile} placeholder="Mobile" maxLength={10} className="input" />
          <button className="btn">Save Profile</button></form>
        {msg && <p className="text-sm">{msg}</p>}
        <button className="btn-ghost" onClick={async () => { await signOut(getAuthClient()); r.replace('/'); }}>Logout</button></section>
      <section className="space-y-4"><h2 className="font-display text-xl">Saved Addresses</h2>
        {addrs.map((a) => (<div key={a.id} className="border border-silver p-4 text-sm flex justify-between gap-4">
          <div><b>{a.fullName}</b> · {a.type}{a.isDefault && ' · Default'}<p>{a.house}, {a.street}{a.landmark ? `, ${a.landmark}` : ''}</p><p>{a.city}, {a.state} {a.pincode} · {a.mobile}</p></div>
          <div className="space-x-3 whitespace-nowrap">{!a.isDefault && <button className="underline" onClick={() => makeDefault(a.id)}>Make default</button>}<button className="underline" onClick={() => del(a.id)}>Delete</button></div></div>))}
        <AddressForm onSaved={load} /></section>
      <section><h2 className="font-display text-xl mb-4">My Orders</h2>
        {orders.length ? orders.map((o) => { const idx = FLOW.indexOf(o.status); return (
          <div key={o.id} className="border border-silver p-4 mb-4 text-sm">
            <div className="flex justify-between"><div><b>{o.orderNumber}</b><p className="text-neutral-600">{o.createdAt?.toDate?.().toLocaleDateString('en-IN')}</p></div>
              <div className="text-right"><p>{inr(o.total)}</p><p className="uppercase text-xs tracking-widest">{String(o.paymentStatus).replace(/_/g, ' ')}</p></div></div>
            <p className="mt-2 text-neutral-700">{o.items?.map((i: any) => `${i.name} (${i.size}) ×${i.qty}`).join(', ')}</p>
            {idx >= 0 ? <div className="flex gap-1 mt-3">{FLOW.map((s, i) => <div key={s} title={s.replace(/_/g, ' ')} className={`h-1 flex-1 ${i <= idx ? 'bg-ink' : 'bg-silver/50'}`} />)}</div> : null}
            <p className="mt-2 uppercase text-xs tracking-widest">{String(o.status).replace(/_/g, ' ')}</p><Link href={`/track/${o.id}`} className="btn !py-2 !px-4 mt-3">Track order</Link></div>); })
          : <p className="text-neutral-600">No orders yet.</p>}</section>
    </div>
  );
}
