import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

class Err extends Error { constructor(m: string, public status = 400) { super(m); } }
const STATUS = z.enum(['pending_approval', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refundeimport { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

class Err extends Error { constructor(m: string, public status = 400) { super(m); } }
const STATUS = z.enum(['pending_approval', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refundeimport { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

class Err extends Error { constructor(m: string, public status = 400) { super(m); } }
const STATUS = z.enum(['pending_approval', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded']);
const S = z.string().max(300).optional();
const Body = z.discriminatedUnion('type', [
  z.object({ type: z.literal('order_accept'), orderId: z.string().min(1) }),
  z.object({ type: z.literal('order_reject'), orderId: z.string().min(1), reason: S }),
  z.object({ type: z.literal('order_update'), orderId: z.string().min(1), status: STATUS, location: S, note: S, courier: S, awb: S, url: S }),
  z.object({ type: z.literal('commission_paid'), orderId: z.string().min(1) }),
]);

async function roleOf(db: Firestore, uid: string) { const s = await db.doc(`admins/${uid}`).get(); const d = s.data(); return s.exists && d?.active !== false ? (d?.role as string) : null; }

// Cancels an order: restores stock, cancels referral commission, refunds online payments (if Razorpay is configured)
async function cancelOrder(db: Firestore, orderId: string, note: string) {
  let paid = false; let orderNumber = '';
  await db.runTransaction(async (tx) => {
    const os = await tx.get(db.doc(`orders/${orderId}`)); const o: any = os.data(); if (!os.exists || !o) throw new Err('Order not found', 404);
    if (['cancelled', 'delivered', 'returned', 'refunded'].includes(o.status)) throw new Err('This order can no longer be cancelled');
    const ids = [...new Set<string>((o.items || []).map((i: any) => i.productId))];
    const snaps = ids.length ? await tx.getAll(...ids.map((id) => db.doc(`products/${id}`))) : [];
    const cs = await tx.get(db.doc(`commissions/${orderId}`));
    snaps.forEach((s) => {
      if (!s.exists) return;
      const vs = (s.data()?.variants ?? []).map((v: any) => { const q = (o.items || []).filter((x: any) => x.productId === s.id && x.variantId === v.id).reduce((a: number, x: any) => a + x.qty, 0); return q ? { ...v, stock: v.stock + q } : v; });
      tx.update(s.ref, { variants: vs });
    });
    tx.update(os.ref, { status: 'cancelled', updatedAt: FieldValue.serverTimestamp(), history: FieldValue.arrayUnion({ status: 'cancelled', at: Date.now(), note }) });
    if (cs.exists && cs.data()?.status !== 'paid') tx.update(cs.ref, { status: 'cancelled' });
    paid = o.paymentStatus === 'paid'; orderNumber = o.orderNumber;
  });
  if (!paid) return 'Order cancelled, stock wapas add ho gaya.';
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  const pq = await db.collection('payments').where('orderId', '==', orderId).limit(1).get(); const pay = pq.docs[0]; const pid = pay?.data()?.gatewayPaymentId;
  if (keyId && secret && pid) {
    const r = await fetch(`https://api.razorpay.com/v1/payments/${pid}/refund`, { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${keyId}:${secret}`).toString('base64'), 'Content-Type': 'application/json' }, body: JSON.stringify({ speed: 'normal', notes: { order: orderNumber } }) });
    if (r.ok) { await pay.ref.update({ status: 'refunded' }); await db.doc(`orders/${orderId}`).update({ paymentStatus: 'refunded' }); return 'Order cancelled aur full refund initiate ho gaya.'; }
  }
  await db.doc(`orders/${orderId}`).update({ paymentStatus: 'refund_pending' });
  return 'Order cancelled. ⚠️ Online payment hua tha: refund Razorpay dashboard se manually karo (status: refund pending).';
}

export async function POST(req: Request) {
  let db; try { db = adminDb(); } catch { return NextResponse.json({ error: 'Server not configured (FIREBASE_SERVICE_ACCOUNT)' }, { status: 503 }); }
  const user = await requireUser(req); if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const role = await roleOf(db, user.uid); if (!role) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const b = parsed.data;
  try {
    if (b.type === 'commission_paid') {
      if (role !== 'owner') throw new Err('Only owner can mark payouts', 403);
      const ref = db.doc(`commissions/${b.orderId}`); const s = await ref.get(); if (!s.exists) throw new Err('Not found', 404);
      if (s.data()?.status !== 'approved') throw new Err('Only approved commissions can be paid');
      await ref.update({ status: 'paid', paidAt: Date.now() }); return NextResponse.json({ ok: true, message: 'Marked as paid ✓' });
    }
    if (!['owner', 'order_manager'].includes(role)) throw new Err('Not allowed', 403);
    const oref = db.doc(`orders/${b.orderId}`);
    if (b.type === 'order_accept') {
      const s = await oref.get(); const o = s.data(); if (!o) throw new Err('Order not found', 404);
      if (o.status !== 'pending_approval') throw new Err('Order already processed');
      await oref.update({ status: 'confirmed', updatedAt: FieldValue.serverTimestamp(), history: FieldValue.arrayUnion({ status: 'confirmed', at: Date.now(), note: 'Seller accepted your order' }) });
      return NextResponse.json({ ok: true, message: 'Order accepted ✓ Ab label print kar sakte ho.' });
    }
    if (b.type === 'order_reject') return NextResponse.json({ ok: true, message: await cancelOrder(db, b.orderId, b.reason?.trim() ? `Seller cancelled: ${b.reason.trim()}` : 'Seller could not fulfil this order') });
    // order_update
    if (b.status === 'cancelled') return NextResponse.json({ ok: true, message: await cancelOrder(db, b.orderId, b.note?.trim() || 'Cancelled by seller') });
    const s = await oref.get(); const o: any = s.data(); if (!o) throw new Err('Order not found', 404);
    if (o.status === 'pending_approval' && b.status !== 'pending_approval') throw new Err('Pehle order Accept karo, phir status badlo.');
    const entry: any = { status: b.status, at: Date.now() };
    for (const k of ['location', 'note', 'courier', 'awb', 'url'] as const) { const v = b[k]?.trim(); if (v) entry[k] = v; }
    const data: any = { status: b.status, updatedAt: FieldValue.serverTimestamp(), history: FieldValue.arrayUnion(entry) };
    if (b.status === 'delivered' && o.paymentMethod === 'cod') data.paymentStatus = 'cod_collected';
    await oref.update(data);
    const cref = db.doc(`commissions/${b.orderId}`); const cs = await cref.get();
    if (cs.exists) { const st = cs.data()?.status;
      if (b.status === 'delivered' && st === 'pending') await cref.update({ status: 'approved', approvedAt: Date.now() });
      if (['returned', 'refunded'].includes(b.status) && st !== 'paid') await cref.update({ status: 'cancelled' }); }
    return NextResponse.json({ ok: true, message: 'Update posted ✓ Customer ko live dikhega' });
  } catch (e: any) {
    if (e instanceof Err) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e); return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
