'use client';
import { useCallback, useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, limit, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
const ROLES = ['product_manager', 'order_manager', 'content_manager'];
export default function Team() {
  const { user, role } = useAuth(); const [list, setList] = useState<any[]>([]); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { const s = await getDocs(collection(db, 'admins')); setList(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))); }, []);
  useEffect(() => { if (role === 'owner') load().catch((e) => setMsg(e.message)); }, [role, load]);
  if (role !== 'owner') return <p className="text-sm">Only the owner can manage the team.</p>;
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const email = String(f.get('email')).trim(); const r = String(f.get('role'));
    try {
      const s = await getDocs(query(collection(db, 'users'), where('email', 'in', [email, email.toLowerCase()]), limit(1)));
      if (s.empty) return setMsg('Is email ka customer account nahi mila. Pehle usse website pe signup karne bolo, phir yahan add karo.');
      await setDoc(doc(db, 'admins', s.docs[0].id), { role: r, active: true, email: email.toLowerCase(), addedAt: Date.now() }); form.reset(); setMsg('Staff added ✓'); load();
    } catch (x: any) { setMsg(x.message); }
  }
  const act = async (fn: () => Promise<void>) => { try { await fn(); load(); } catch (x: any) { setMsg(x.message); } };
  return (
    <div className="space-y-8 max-w-xl"><h1 className="font-display text-3xl">Team & Access</h1>
      <p className="text-sm text-neutral-600">Sirf tu (owner) staff add kar sakta hai. Koi customer khud admin nahi ban sakta.</p>{msg && <p className="text-sm">{msg}</p>}
      <form onSubmit={add} className="grid gap-3 border border-silver p-4"><input name="email" type="email" required placeholder="Staff ka email (jisne site pe signup kiya ho)" className="input" />
        <select name="role" className="input">{ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select><button className="btn">Give access</button></form>
      <div>{list.map((a) => (
        <div key={a.id} className="flex justify-between items-center border-b border-silver py-3 text-sm gap-2">
          <span>{a.email || a.id} · <b>{a.role}</b>{a.active === false && ' · DISABLED'}{a.id === user?.uid && ' · you'}</span>
          {a.id !== user?.uid && <span className="space-x-3 whitespace-nowrap">
            <button className="underline" onClick={() => act(() => updateDoc(doc(db, 'admins', a.id), { active: a.active === false }))}>{a.active === false ? 'Enable' : 'Disable'}</button>
            <button className="underline" onClick={() => confirm('Remove access?') && act(() => deleteDoc(doc(db, 'admins', a.id)))}>Remove</button></span>}
        </div>))}</div>
    </div>
  );
}
