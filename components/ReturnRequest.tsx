'use client';
import { useState } from 'react';
import { useAuth } from './AuthProvider';
const DAYS = 7;
export default function ReturnRequest({ order }: { order: any }) {
  const { user } = useAuth(); const [open, setOpen] = useState(false); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  if (order.status === 'return_requested') return <p className="text-sm border border-silver p-3">↩ Return request bhej di gayi hai. Seller jaldi contact karega.</p>;
  if (order.status !== 'delivered') return null;
  const dAt = [...(order.history || [])].reverse().find((h: any) => h.status === 'delivered')?.at || 0;
  if (dAt && Date.now() - dAt > DAYS * 864e5) return <p className="text-xs text-neutral-500">Return window ({DAYS} din) khatam ho chuki hai.</p>;
  async function send() {
    if (reason.trim().length < 3) return setMsg('Reason likh'); setBusy(true); setMsg('');
    try { const r = await fetch('/api/customer', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user!.getIdToken()}` }, body: JSON.stringify({ action: 'return_request', orderId: order.id, reason }) }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Failed'); setMsg('Return request bhej di ✓'); } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <div className="border border-silver p-4 space-y-3 text-sm">
      {!open ? <button className="btn-ghost !py-2" onClick={() => setOpen(true)}>↩ Return / exchange request</button> : <>
        <p className="text-xs uppercase tracking-widest">Return ka reason</p>
        <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Size fit nahi hua / damaged / galat product…" maxLength={300} />
        <button disabled={busy} className="btn !py-2" onClick={send}>{busy ? 'Sending…' : 'Send request'}</button></>}
      {msg && <p className="text-xs">{msg}</p>}
    </div>
  );
}
