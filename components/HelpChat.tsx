'use client';
import { useEffect, useRef, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from './AuthProvider';
const QUICK = ['Mera order kahan hai?', 'Return / exchange karna hai', 'Size ke bare me poochna hai', 'Payment ka issue hai'];
// On-site customer support chat: customer writes here, seller replies from Admin -> Help
export default function HelpChat() {
  const { user } = useAuth(); const [msgs, setMsgs] = useState<any[]>([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const end = useRef<HTMLDivElement>(null);
  const call = async (body: any) => fetch('/api/customer', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify(body) });
  useEffect(() => {
    if (!user) return; call({ action: 'support_seen' }).catch(() => {});
    return onSnapshot(query(collection(db, 'support', user.uid, 'messages'), orderBy('at')), (s) => { setMsgs(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))); call({ action: 'support_seen' }).catch(() => {}); }, (e) => setErr(e.message));
  }, [user]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs.length]);
  async function send(t: string) {
    if (!t.trim() || !user) return; setBusy(true); setErr('');
    try { const r = await call({ action: 'support_send', text: t }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Message nahi gaya'); setText(''); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <div className="space-y-4">
      <div><h2 className="font-display text-2xl tracking-widest">Help</h2><p className="text-sm text-neutral-600 mt-1">Koi bhi sawal ho, yahin likh. Seller ka reply isi jagah dikhega.</p></div>
      <div className="border border-silver bg-white/50 h-[52vh] overflow-y-auto p-3 space-y-2">
        {!msgs.length && <div className="text-sm text-neutral-500 text-center pt-10 space-y-3"><p>Abhi koi message nahi. Shuru kar 👇</p><div className="flex flex-wrap gap-2 justify-center">{QUICK.map((q) => <button key={q} onClick={() => send(q)} className="border border-silver px-3 py-1 text-xs">{q}</button>)}</div></div>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-3 py-2 text-sm whitespace-pre-wrap ${m.from === 'user' ? 'bg-ink text-ivory' : 'bg-silver/40'}`}>{m.text}
              <p className="text-[10px] opacity-60 mt-1">{m.from === 'admin' ? 'Seller · ' : ''}{new Date(m.at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</p></div></div>))}
        <div ref={end} />
      </div>
      {err && <p className="text-sm text-red-700">{err}</p>}
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2"><input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Apna message likh…" maxLength={1000} /><button disabled={busy} className="btn !px-5">{busy ? '…' : 'Send'}</button></form>
    </div>
  );
}
