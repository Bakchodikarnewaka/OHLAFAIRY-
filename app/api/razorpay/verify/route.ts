import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';
import { notifyNewOrder } from '@/lib/notify';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const user = await requireUser(req); if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = b;
  if (![oid, pid, sig].every((x) => typeof x === 'string')) return NextResponse.json({ error: 'Invalid' }, { status: 400 });
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '').update(`${oid}|${pid}`).digest('hex');
  const x = Buffer.from(expected), y = Buffer.from(sig);
  if (x.length !== y.length || !crypto.timingSafeEqual(x, y)) return NextResponse.json({ error: 'Signature mismatch' }, { status: 400 });
  const db = adminDb();
  const q = await db.collection('payments').where('gatewayOrderId', '==', oid).limit(1).get();
  if (q.empty) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const pay = q.docs[0]; const pd = pay.data();
  if (pd.userId !== user.uid) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (pd.status === 'paid') return NextResponse.json({ ok: true }); // idempotent
  try { await db.doc(`paymentIds/${pid}`).create({ orderId: pd.orderId }); } // same payment id can never settle two orders
  catch { const ex = await db.doc(`paymentIds/${pid}`).get(); if (ex.data()?.orderId !== pd.orderId) return NextResponse.json({ error: 'Duplicate payment' }, { status: 409 }); }
  const batch = db.batch();
  batch.update(pay.ref, { status: 'paid', gatewayPaymentId: pid, verifiedServerSide: true });
  batch.update(db.doc(`orders/${pd.orderId}`), { paymentStatus: 'paid', status: 'pending_approval', updatedAt: FieldValue.serverTimestamp(), history: FieldValue.arrayUnion({ status: 'pending_approval', at: Date.now(), note: 'Payment received — waiting for seller confirmation' }) });
  await batch.commit();
  await notifyNewOrder(db, pd.orderId);
  return NextResponse.json({ ok: true });
}
