'use client';
import { useEffect, useState } from 'react';
import { addDoc, collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from './AuthProvider';
export default function AddressForm({ onSaved }: { onSaved?: () => void }) {
  const { user } = useAuth(); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [pre, setPre] = useState({ fullName: '', mobile: '' });
  useEffect(() => { if (user) getDoc(doc(db, 'users', user.uid)).then((s) => setPre({ fullName: s.data()?.fullName || '', mobile: s.data()?.mobile || '' })).catch(() => {}); }, [user]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!user) return; const form = e.currentTarget; const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!/^[6-9]\d{9}$/.test(f.mobile)) return setErr('Enter a valid 10-digit Indian mobile number');
    if (!/^[1-9]\d{5}$/.test(f.pincode)) return setErr('Enter a valid 6-digit PIN code');
    setBusy(true);
    try {
      const col = collection(db, 'users', user.uid, 'addresses'); const first = (await getDocs(col)).empty;
      await addDoc(col, { fullName: f.fullName.trim(), mobile: f.mobile, house: f.house.trim(), street: f.street.trim(), landmark: f.landmark?.trim() || '', city: f.city.trim(), state: f.state.trim(), pincode: f.pincode, type: f.type, isDefault: first, createdAt: Date.now() });
      setErr(''); form.reset(); onSaved?.();
    } catch (x: any) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2" key={pre.fullName + pre.mobile}>
      <input name="fullName" required placeholder="Full Name" defaultValue={pre.fullName} className="input" /><input name="mobile" required placeholder="Mobile Number" inputMode="numeric" maxLength={10} defaultValue={pre.mobile} className="input" />
      <input name="house" required placeholder="House / Flat / Building" className="input" /><input name="street" required placeholder="Street / Area / Locality" className="input" />
      <input name="landmark" placeholder="Landmark (optional)" className="input" /><input name="city" required placeholder="City" className="input" />
      <input name="state" required placeholder="State" className="input" /><input name="pincode" required placeholder="PIN Code" inputMode="numeric" maxLength={6} className="input" />
      <select name="type" className="input"><option value="home">Home</option><option value="work">Work</option><option value="other">Other</option></select>
      <button disabled={busy} className="btn">{busy ? 'Saving…' : 'Save Address'}</button>
      {err && <p className="text-sm text-red-700 md:col-span-2">{err}</p>}
    </form>
  );
}
