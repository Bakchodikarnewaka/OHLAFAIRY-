'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db, getAuthClient } from '@/lib/firebase/client';
import { uploadToCloudinary } from '@/components/Uploader';
import { useAuth } from '@/components/AuthProvider';
import AddressForm from '@/components/AddressForm';
import EarnPanel from '@/components/EarnPanel';
import HelpChat from '@/components/HelpChat';
import { inr } from '@/lib/site';
const L = (s: string) => String(s).replace(/_/g, ' ');
const TABS = [['profile', 'Profile'], ['orders', 'Orders'], ['earn', 'Creator Earnings'], ['help', 'Help']] as const;
type Tab = (typeof TABS)[number][0];
export default function Account() {
  const { user, loading } = useAuth(); const r = useRouter();
  const [tab, setTab] = useState<Tab>('profile'); const [unread, setUnread] = useState(0);
  const [profile, setProfile] = useState<any>(null); const [addrs, setAddrs] = useState<any[]>([]); const [orders, setOrders] = useState<any[]>([]);
  const [edit, setEdit] = useState(false); const [showAddr, setShowAddr] = useState(false); const [msg, setMsg] = useState('');
  useEffect(() => { const h = location.hash.replace('#', ''); if (TABS.some((t) => t[0] === h)) setTab(h as Tab); }, []);
  const go = (t: Tab) => { setTab(t); try { history.replaceState(null, '', '#' + t); } catch {} };
  const load = useCallback(async () => {
    if (!user) return;
    const [p, a, o] = await Promise.all([getDoc(doc(db, 'users', user.uid)), getDocs(collection(db, 'users', user.uid, 'addresses')), getDocs(query(collection(db, 'orders'), where('userId', '==', user.uid)))]);
    const pd = p.data() ?? {}; setProfile(pd); if (!pd.fullName || !pd.mobile) setEdit(true);
    setAddrs(a.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((x, y) => y.isDefault - x.isDefault || x.createdAt - y.createdAt));
    setOrders(o.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((x, y) => (y.createdAt?.toMillis?.() ?? 0) - (x.createdAt?.toMillis?.() ?? 0)));
  }, [user]);
  useEffect(() => { if (!loading && !user) r.replace('/login?next=/account'); else load(); }, [loading, user, load, r]);
  useEffect(() => { if (!user) return; return onSnapshot(doc(db, 'support', user.uid), (s) => setUnread(Number(s.data()?.unreadUser || 0)), () => {}); }, [user]);
  if (loading || !user || !profile) return <p className="p-10">Loading…</p>;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const mobile = String(f.get('mobile') || '').trim(); const name = String(f.get('fullName') || '').trim();
    if (!name) return setMsg('Name daal'); if (!/^[6-9]\d{9}$/.test(mobile)) return setMsg('Valid 10-digit mobile number daal');
    await updateDoc(doc(db, 'users', user!.uid), { fullName: name, mobile }); setMsg('Profile saved ✓'); setEdit(false); load();
  }
  async function photo(file?: File) {
    if (!file) return; if (!file.type.startsWith('image/') || file.size > 5_000_000) return setMsg('Image only, max 5 MB');
    try { setMsg('Uploading…'); const url = await uploadToCloudinary(file); await updateDoc(doc(db, 'users', user!.uid), { avatarUrl: url }); setMsg('Photo updated ✓'); load(); } catch (e: any) { setMsg(e.message); }
  }
  async function makeDefault(id: string) { const b = writeBatch(db); addrs.forEach((a) => b.update(doc(db, 'users', user!.uid, 'addresses', a.id), { isDefault: a.id === id })); await b.commit(); load(); }
  async function del(id: string) { if (confirm('Address delete karna hai?')) { await deleteDoc(doc(db, 'users', user!.uid, 'addresses', id)); load(); } }
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <h1 className="font-display text-3xl tracking-widest">My Account</h1>
      <div className="flex gap-1 overflow-x-auto border-b border-silver -mx-4 px-4">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => go(k)} className={`relative px-3 py-3 text-xs uppercase tracking-widest whitespace-nowrap border-b-2 transition ${tab === k ? 'border-ink text-ink' : 'border-transparent text-neutral-500'}`}>
            {l}{k === 'help' && unread > 0 && <span className="absolute top-2 right-0 h-2 w-2 rounded-full bg-red-600" />}</button>))}
      </div>
      {msg && tab === 'profile' && <p className="text-sm bg-white/60 border border-silver px-3 py-2">{msg}</p>}

      {tab === 'profile' && (<div className="space-y-10">
        <section className="space-y-4"><h2 className="font-display text-xl">Profile</h2>
          <div className="flex items-center gap-4"><div className="h-16 w-16 rounded-full bg-silver/40 overflow-hidden shrink-0">{profile.avatarUrl && <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />}</div>
            <label className="btn-ghost !py-2 !px-4 cursor-pointer">{profile.avatarUrl ? 'Change photo' : 'Add photo'}<input type="file" hidden accept="image/*" onChange={(e) => photo(e.target.files?.[0])} /></label></div>
          {edit ? (
            <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
              <input name="fullName" defaultValue={profile.fullName ?? ''} placeholder="Full name" className="input" />
              <input value={profile.email ?? ''} disabled className="input opacity-60" />
              <input name="mobile" defaultValue={profile.mobile ?? ''} placeholder="Mobile (10 digits)" inputMode="numeric" maxLength={10} className="input" />
              <div className="flex gap-3"><button className="btn">Save</button>{profile.fullName && profile.mobile && <button type="button" className="btn-ghost" onClick={() => setEdit(false)}>Cancel</button>}</div></form>
          ) : (
            <div className="border border-silver p-4 text-sm flex justify-between items-start gap-4">
              <div><p className="font-medium text-base">{profile.fullName}</p><p className="text-neutral-600">{profile.email}</p><p className="text-neutral-600">+91 {profile.mobile}</p></div>
              <button className="underline text-xs uppercase tracking-widest" onClick={() => setEdit(true)}>Edit</button></div>)}
          <button className="btn-ghost" onClick={async () => { await signOut(getAuthClient()); r.replace('/'); }}>Logout</button></section>
        <section className="space-y-4"><h2 className="font-display text-xl">Saved Addresses</h2>
          {addrs.map((a) => (<div key={a.id} className="border border-silver p-4 text-sm flex justify-between gap-4">
            <div><b>{a.fullName}</b> · {a.type}{a.isDefault && <span className="ml-2 text-xs bg-ink text-ivory px-2 py-0.5">DEFAULT</span>}<p>{a.house}, {a.street}{a.landmark ? `, ${a.landmark}` : ''}</p><p>{a.city}, {a.state} {a.pincode} · {a.mobile}</p></div>
            <div className="space-y-2 text-right whitespace-nowrap">{!a.isDefault && <button className="underline block" onClick={() => makeDefault(a.id)}>Make default</button>}<button className="underline block" onClick={() => del(a.id)}>Delete</button></div></div>))}
          {(showAddr || !addrs.length) ? (<div className="border border-dashed border-silver p-4 space-y-3"><AddressForm onSaved={() => { setShowAddr(false); setMsg('Address saved ✓'); load(); }} />
            {addrs.length > 0 && <button className="underline text-xs" onClick={() => setShowAddr(false)}>Cancel</button>}</div>)
            : <button className="btn-ghost" onClick={() => setShowAddr(true)}>+ Add new address</button>}</section></div>)}

      {tab === 'orders' && (<section><h2 className="font-display text-xl mb-4">My Orders</h2>
        {orders.length ? orders.map((o) => (
          <div key={o.id} className="border border-silver p-4 mb-4 text-sm">
            <div className="flex justify-between"><div><b>{o.orderNumber}</b><p className="text-neutral-600">{o.createdAt?.toDate?.().toLocaleDateString('en-IN')}</p></div>
              <div className="text-right"><p>{inr(o.total)}</p><p className="uppercase text-xs tracking-widest">{L(o.paymentStatus)}</p></div></div>
            <p className="mt-2 text-neutral-700">{o.items?.map((i: any) => `${i.name} (${i.size}) ×${i.qty}`).join(', ')}</p>
            <p className="mt-2 uppercase text-xs tracking-widest">{o.status === 'pending_approval' ? 'Awaiting seller confirmation' : o.status === 'order_placed' ? 'Payment pending' : L(o.status)}</p>
            <Link href={`/track/${o.id}`} className="btn !py-2 !px-4 mt-3">Track order</Link></div>))
          : <p className="text-neutral-600">No orders yet.</p>}</section>)}

      {tab === 'earn' && <EarnPanel />}
      {tab === 'help' && <HelpChat />}
    </div>
  );
}
