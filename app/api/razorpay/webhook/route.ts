import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase/admin';
import { notifyNewOrder } from '@/lib/notify';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Razorpay Dashboard → Webhooks → URL: https://YOUR_DOMAIN/api/razorpay/webhook  (events: payment.captured, payment.failed)
export async function POST(req: Request) {
  const raw = await req.text(); const sig = req.headers.get('x-razorpay-signature') ?? '';
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || '').update(raw).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(sig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return NextResponse.json({ error: 'bad signature' }, { status: 400 });
  const ev = JSON.parse(raw); const p = ev?.payload?.payment?.entity; if (!p) return NextResponse.json({ ok: true });
  const db = adminDb(); const q = await db.collection('payments').where('gatewayOrderId', '==', p.order_id).limit(1).get();
  if (q.empty) return NextResponse.json({ ok: true });
  const pay = q.docs[0]; const pd = pay.data();
  if (ev.event === 'payment.captured' && pd.status !== 'paid') {
    try { await db.doc(`paymentIds/${p.id}`).create({ orderId: pd.orderId }); } catch {}
    const batch = db.batch(); batch.update(pay.ref, { status: 'paid', gatewayPaymentId: p.id, verifiedServerSide: true });
    batch.update(db.doc(`orders/${pd.orderId}`), { paymentStatus: 'paid', status: 'pending_approval', updatedAt: FieldValue.serverTimestamp(), history: FieldValue.arrayUnion({ status: 'pending_approval', at: Date.now(), note: 'Payment received — waiting for seller confirmation' }) });
    await batch.commit();
    await notifyNewOrder(db, pd.orderId);
  } else if (ev.event === 'payment.failed' && pd.status !== 'paid') {
    await pay.ref.update({ status: 'failed' }); await db.doc(`orders/${pd.orderId}`).update({ paymentStatus: 'failed', updatedAt: FieldValue.serverTimestamp() });
  }
  return NextResponse.json({ ok: true });
}
