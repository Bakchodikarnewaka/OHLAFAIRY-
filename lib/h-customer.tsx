import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';
import { sendAlert } from '@/lib/notify';

const RETURN_DAYS = 7;
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('support_send'), text: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.literal('support_seen') }),
  z.object({ action: z.literal('return_request'), orderId: z.string().min(1), reason: z.string().trim().min(3).max(300) }),
]);

export async function POST(req: Request) {
  let db; try { db = adminDb(); } catch { return NextResponse.json({ error: 'Server not configured' }, { status: 503 }); }
  const user = await requireUser(req); if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const b = parsed.data; const base = process.env.NEXT_PUBLIC_SITE_URL || '';

  if (b.action === 'support_send') {
    const ud = (await db.doc(`users/${user.uid}`).get()).data() || {}; const name = ud.fullName || user.email || 'Customer';
    const tref = db.doc(`support/${user.uid}`); const t = (await tref.get()).data(); const now = Date.now();
    if (t?.lastUserAt && now - t.lastUserAt < 1500) return NextResponse.json({ error: 'Thoda ruk ke bhejo' }, { status: 429 });
    await tref.collection('messages').add({ from: 'user', text: b.text, at: now });
    await tref.set({ userId: user.uid, name, mobile: ud.mobile || '', lastText: b.text.slice(0, 120), lastAt: now, lastUserAt: now, unreadAdmin: FieldValue.increment(1) }, { merge: true });
    await sendAlert(`Customer message - ${name}`, b.text.slice(0, 300), `${base}/admin/help`);
    return NextResponse.json({ ok: true });
  }
  if (b.action === 'support_seen') { await db.doc(`support/${user.uid}`).set({ unreadUser: 0 }, { merge: true }); return NextResponse.json({ ok: true }); }

  // return_request
  const oref = db.doc(`orders/${b.orderId}`); const o: any = (await oref.get()).data();
  if (!o || o.userId !== user.uid) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (o.status !== 'delivered') return NextResponse.json({ error: 'Return sirf delivered order pe ho sakta hai' }, { status: 400 });
  const dAt = [...(o.history || [])].reverse().find((h: any) => h.status === 'delivered')?.at || 0;
  if (dAt && Date.now() - dAt > RETURN_DAYS * 864e5) return NextResponse.json({ error: `Return window (${RETURN_DAYS} din) khatam ho gayi` }, { status: 400 });
  await oref.update({ status: 'return_requested', updatedAt: FieldValue.serverTimestamp(), history: FieldValue.arrayUnion({ status: 'return_requested', at: Date.now(), note: `Customer reason: ${b.reason}` }) });
  await sendAlert(`Return request ${o.orderNumber}`, `${o.address?.fullName}: ${b.reason}`, `${base}/admin/orders`);
  return NextResponse.json({ ok: true });
}
