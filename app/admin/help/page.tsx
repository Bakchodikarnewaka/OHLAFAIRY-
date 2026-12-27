'use client';
import { useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
export default function HelpInbox() {
  const { user } = useAuth(); const [threads, setThreads] = useState<any[]>([]); const [sel, setSel] = useState<any>(null); const [msgs, setMsgs] = useState<any[]>([]); const [text, setText] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null);
  const call = async (body: any) => fetch('/api/admin/action', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify(body) });
  useEffect(() => onSnapshot(query(collection(db, 'support'), limit(200)), (s) => setThreads(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))), (e) => setErr(e.message)), []);
  useEffect(() => {
    if (!sel) return; setMsgs([]); call({ type: 'support_read', userId: sel.id }).catch(() => {});
    return onSnapshot(query(collection(db, 'support', sel.id, 'messages'), orderBy('at')), (s) => { setMsgs(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))); call({ type: 'support_read', userId: sel.id }).catch(() => {}); }, (e) => setErr(e.message));
  }, [sel?.id]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs.length]);
  async function reply(e: React.FormEvent) {
    e.preventDefault(); if (!text.trim() || !sel) return; setBusy(true); setErr('');
    try { const r = await call({ type: 'support_reply', userId: sel.id, text }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${d.error || 'Failed'} (code ${r.status})`); setText(''); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <div className="space-y-5"><h1 className="font-display text-3xl">Help inbox</h1>{err && <p className="text-sm text-red-700">{err}</p>}
      {!sel ? (<div>{!threads.length && <p className="text-sm text-neutral-600">Abhi koi customer message nahi.</p>}
        {threads.map((t) => <button key={t.id} onClick={() => setSel(t)} className="w-full text-left border-b border-silver py-3 flex justify-between gap-3">
          <span><b>{t.name || 'Customer'}</b>{t.mobile && <span className="text-xs text-neutral-500"> · {t.mobile}</span>}<br /><span className="text-sm text-neutral-600">{t.lastText}</span></span>
          <span className="text-right text-xs text-neutral-500 whitespace-nowrap">{t.lastAt ? new Date(t.lastAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : ''}{t.unreadAdmin > 0 && <><br /><span className="bg-accent text-ivory px-1.5 py-0.5 rounded-full">{t.unreadAdmin} new</span></>}</span></button>)}</div>
      ) : (<div className="space-y-3">
        <button className="underline text-sm" onClick={() => setSel(null)}>← Sab chats</button>
        <p className="font-display text-xl">{sel.name}{sel.mobile && <span className="text-sm text-neutral-500"> · {sel.mobile}</span>}</p>
        <div className="border border-silver bg-white/50 h-[50vh] overflow-y-auto p-3 space-y-2">{msgs.map((m) => (
          <div key={m.id} className={`flex ${m.from === 'admin' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] px-3 py-2 text-sm whitespace-pre-wrap ${m.from === 'admin' ? 'bg-ink text-ivory' : 'bg-silver/40'}`}>{m.text}
            <p className="text-[10px] opacity-60 mt-1">{new Date(m.at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</p></div></div>))}<div ref={end} /></div>
        <form onSubmit={reply} className="flex gap-2"><input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply likh…" maxLength={1000} /><button disabled={busy} className="btn !px-5">{busy ? '…' : 'Reply'}</button></form></div>)}
    </div>
  );
}
