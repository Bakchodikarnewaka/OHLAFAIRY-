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
  useEffect(() => { try { const p = new URLSearchParams(location.search).get('ref'); if (p && /^[A-Za-z0-9]{4,20}$/.test(p)) saveRef(p); } catch {} }, []);
  useEffect(() => onAuthStateChanged(getAuthClient(), async (u) => {
    let role: string | null = null;
    if (u) {
      try {
        const ref = doc(db, 'users', u.uid);
        if (!(await getDoc(ref)).exists())
          await setDoc(ref, { fullName: u.displayName || '', email: u.email || '', mobile: (u.phoneNumber || '').replace('+91', ''), avatarUrl: u.photoURL || '', createdAt: serverTimestamp() });
        const a = await getDoc(doc(db, 'admins', u.uid));
        role = a.exists() && a.data().active !== false ? (a.data().role as string) : null;
      } catch (e) { console.error(e); }
    }
    setS({ user: u, role, loading: false, refCode: u ? u.uid.slice(0, 8) : null });
  }), []);
  return <C.Provider value={s}>{children}</C.Provider>;
}
