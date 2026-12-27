'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, getAuthClient } from '@/lib/firebase/client';
import { saveRef } from '@/lib/ref';
type Ctx = { user: User | null; role: string | null; loading: boolean; refCode: string | null };
const C = createContext<Ctx>({ user: null, role: null, loading: true, refCode: null });
export const useAuth = () => useContext(C);
export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Ctx>({ user: null, role: null, loading: true, refCode: null });
  useEffect(() => {
    try {
      const p = new URLSearchParams(location.search).get('ref');
      if (p && /^[A-Za-z0-9]{4,20}$/.test(p)) {
        saveRef(p); const k = 'olf_click_' + p.toUpperCase(); const day = new Date().toDateString();
        if (localStorage.getItem(k) !== day) { localStorage.setItem(k, day); fetch('/api/affiliate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'click', code: p }) }).catch(() => {}); }
      }
    } catch {}
  }, []);
  useEffect(() => onAuthStateChanged(getAuthClient(), async (u) => {
    let role: string | null = null; let code: string | null = null;
    if (u) {
      try {
        const ref = doc(db, 'users', u.uid); let snap = await getDoc(ref);
        if (!snap.exists()) { await setDoc(ref, { fullName: u.displayName || '', email: u.email || '', mobile: (u.phoneNumber || '').replace('+91', ''), avatarUrl: u.photoURL || '', createdAt: serverTimestamp() }); snap = await getDoc(ref); }
        code = snap.data()?.refCode || null;
        const a = await getDoc(doc(db, 'admins', u.uid));
        role = a.exists() && a.data().active !== false ? (a.data().role as string) : null;
      } catch (e) { console.error(e); }
    }
    setS({ user: u, role, loading: false, refCode: u ? code || u.uid.slice(0, 8) : null }); // uid-prefix link works until the short code is ready
    if (u && !code) { // create the short readable code once
      u.getIdToken().then((t) => fetch('/api/affiliate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` }, body: JSON.stringify({ action: 'code' }) }))
        .then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.code) setS((x) => ({ ...x, refCode: d.code })); }).catch(() => {});
    }
  }), []);
  return <C.Provider value={s}>{children}</C.Provider>;
}
