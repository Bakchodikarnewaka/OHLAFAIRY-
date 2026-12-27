import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';
import { notifyNewOrder } from '@/lib/notify';

class Err extends Error { constructor(m: string, public status = 400) { super(m); } }
const Body = z.object({
  items: z.array(z.object({ productId: z.string().min(1).max(120), variantId: z.string().min(1).max(200), qty: z.number().int().min(1).max(10) })).min(1).max(30),
  addressId: z.string().min(1).max(60), method: z.enum(['razorpay', 'cod']), coupon: z.string().max(40).optional(), ref: z.string().regex(/^[A-Za-z0-9]{4,20}$/).optional(),
});

export async function POST(req: Request) {
  let db;
  try { db = adminDb(); } catch { return NextResponse.json({ error: 'Server is not configured (FIREBASE_SERVICE_ACCOUNT missing)' }, { status: 503 }); }
  const user = await requireUser(req); if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const { items, addressId, method, coupon, ref } = parsed.data;

  const addrSnap = await db.doc(`users/${user.uid}/addresses/${addressId}`).get();
  if (!addrSnap.exists) return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  const a = addrSnap.data()!; const address = { fullName: a.fullName, mobile: a.mobile, house: a.house, street: a.street, landmark: a.landmark || '', city: a.city, state: a.state, pincode: a.pincode, type: a.type };
  const [shipS, codS, homeS] = await Promise.all([db.doc('settings/shipping').get(), db.doc('settings/cod').get(), db.doc('settings/home').get()]);
  const sc = { flat: 79, freeAbove: 999, ...(shipS.data() || {}) } as any;
  const cod = { enabled: true, extraCharge: 50, min: 300, max: 10000, blockedPincodes: [] as string[], ...(codS.data() || {}) } as any;
  const pct = Number(homeS.data()?.affiliatePercent ?? 5);

  // Affiliate: friendly code (refCodes/CODE) or legacy link (first 8 chars of uid). No self-referral.
  let referrerId: string | null = null;
  if (ref) {
    const cs = await db.doc(`refCodes/${ref.toUpperCase()}`).get(); let rid: string | null = cs.exists ? cs.data()!.uid : null;
    if (!rid) {
      const q = await db.collection('users').where(FieldPath.documentId(), '>=', ref).where(FieldPath.documentId(), '<', ref + '\uf8ff').limit(2).get();
      if (q.size === 1) rid = q.docs[0].id;
    }
    if (rid && rid !== user.uid) referrerId = rid;
  }
  // Optional: first order via a friend's link gets a discount (set in Admin -> Site & Settings, 0 = off)
  const fp = Number(homeS.data()?.friendDiscountPercent ?? 0);
  const firstOrder = referrerId && fp > 0 ? (await db.collection('orders').where('userId', '==', user.uid).limit(1).get()).empty : false;

  let result: any;
  try {
    result = await db.runTransaction(async (tx) => {
      const pids = [...new Set(items.map((i) => i.productId))];
      const pSnaps = await tx.getAll(...pids.map((id) => db.doc(`products/${id}`)));
      const counterRef = db.doc('counters/orders'); const counter = await tx.get(counterRef);
      let couponRef: any = null; let cd: any = null; let used: any = null;
      if (coupon) {
        const q = await tx.get(db.collection('coupons').where('code', '==', coupon).limit(1));
        if (!q.empty) { couponRef = q.docs[0].ref; cd = q.docs[0].data(); used = await tx.get(couponRef.collection('redemptions').doc(user.uid)); }
      }
      const products = new Map(pSnaps.map((s) => [s.id, s])); const variants = new Map<string, any[]>(); const lines: any[] = [];
      for (const it of items) {
        const snap = products.get(it.productId); const p: any = snap?.data();
        if (!snap?.exists || !p.isVisible) throw new Err('A product in your cart is unavailable');
        const vs = variants.get(it.productId) ?? JSON.parse(JSON.stringify(p.variants ?? []));
        const v = vs.find((x: any) => x.id === it.variantId); if (!v) throw new Err('A product option is unavailable');
        if (v.stock < it.qty) throw new Err(`${p.name} (${v.size}) — only ${v.stock} left`, 409);
        v.stock -= it.qty; variants.set(it.productId, vs);
        lines.push({ productId: it.productId, variantId: it.variantId, name: p.name, size: v.size, color: v.color, unitPrice: Number(p.price), qty: it.qty, image: p.images?.[0] ?? '' });
      }
      const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
      const shipping = subtotal >= sc.freeAbove ? 0 : sc.flat;
      let discount = 0;
      if (coupon) {
        const now = Date.now();
        if (!cd || cd.active === false) throw new Err('Invalid coupon');
        if ((cd.expiresAt?.toMillis?.() ?? Infinity) < now || (cd.startsAt?.toMillis?.() ?? 0) > now) throw new Err('Coupon expired');
        if (subtotal < (cd.minOrder ?? 0)) throw new Err(`Minimum order ₹${cd.minOrder} for this coupon`);
        if (used?.exists) throw new Err('Coupon already used');
        if (cd.usageLimit && (cd.used ?? 0) >= cd.usageLimit) throw new Err('Coupon limit reached');
        discount = cd.type === 'percent' ? subtotal * (cd.value / 100) : cd.value;
        if (cd.maxDiscount) discount = Math.min(discount, cd.maxDiscount);
        discount = Math.min(Math.round(discount), subtotal);
      }
      let friendDiscount = 0;
      if (referrerId && fp > 0 && firstOrder) { friendDiscount = Math.round(((subtotal - discount) * fp) / 100); discount += friendDiscount; }
      let codCharge = 0;
      if (method === 'cod') {
        const t0 = subtotal - discount + shipping;
        if (!cod.enabled) throw new Err('Cash on Delivery is not available');
        if ((cod.blockedPincodes || []).includes(address.pincode)) throw new Err('COD is not available for your PIN code');
        if (t0 < cod.min || t0 > cod.max) throw new Err(`COD is available for orders between ₹${cod.min} and ₹${cod.max}`);
        codCharge = cod.extraCharge || 0;
      }
      const total = subtotal - discount + shipping + codCharge;
      const commission = referrerId && pct > 0 ? Math.round(((subtotal - discount) * pct) / 100) : 0;
      const n = (counter.data()?.n ?? 1000) + 1; const orderNumber = 'OLF' + n;
      // COD goes straight to the seller for approval; online orders wait for payment first.
      const status = method === 'cod' ? 'pending_approval' : 'order_placed';
      const orderRef = db.collection('orders').doc();
      tx.set(counterRef, { n });
      variants.forEach((vs, pid) => tx.update(db.doc(`products/${pid}`), { variants: vs }));
      tx.set(orderRef, { userId: user.uid, orderNumber, items: lines, address, subtotal, discount, shipping, codCharge, total, couponId: couponRef?.id ?? null,
        referrerId: commission > 0 ? referrerId : null, commission, friendDiscount, paymentMethod: method, paymentStatus: method === 'cod' ? 'cod_pending' : 'pending', status,
        history: [{ status, at: Date.now(), note: method === 'cod' ? 'Order placed — waiting for seller confirmation' : 'Waiting for payment' }], createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      if (commission > 0) tx.set(db.doc(`commissions/${orderRef.id}`), { referrerId, orderId: orderRef.id, orderNumber, orderAmount: subtotal - discount, percent: pct, amount: commission, status: 'pending', createdAt: FieldValue.serverTimestamp() });
      if (couponRef) { tx.set(couponRef.collection('redemptions').doc(user.uid), { orderId: orderRef.id, at: Date.now() }); tx.update(couponRef, { used: FieldValue.increment(1) }); }
      return { orderId: orderRef.id, orderNumber, total, lines, couponId: couponRef?.id ?? null, hasCommission: commission > 0 };
    });
  } catch (e: any) {
    if (e instanceof Err) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e); return NextResponse.json({ error: 'Could not create order' }, { status: 500 });
  }
  if (method === 'cod') { await notifyNewOrder(db, result.orderId); return NextResponse.json({ orderId: result.orderId, orderNumber: result.orderNumber }); }

  async function rollback(msg: string, code: number) {
    await db.runTransaction(async (tx) => {
      const ids = [...new Set<string>(result.lines.map((l: any) => l.productId))]; const snaps = await tx.getAll(...ids.map((id) => db.doc(`products/${id}`)));
      snaps.forEach((s) => { const vs = (s.data()?.variants ?? []).map((v: any) => { const l = result.lines.filter((x: any) => x.productId === s.id && x.variantId === v.id); return l.length ? { ...v, stock: v.stock + l.reduce((q: number, x: any) => q + x.qty, 0) } : v; }); tx.update(s.ref, { variants: vs }); });
      tx.update(db.doc(`orders/${result.orderId}`), { status: 'cancelled', paymentStatus: 'failed', updatedAt: FieldValue.serverTimestamp() });
      if (result.hasCommission) tx.set(db.doc(`commissions/${result.orderId}`), { status: 'cancelled' }, { merge: true });
      if (result.couponId) { tx.delete(db.doc(`coupons/${result.couponId}/redemptions/${user!.uid}`)); tx.update(db.doc(`coupons/${result.couponId}`), { used: FieldValue.increment(-1) }); }
    });
    return NextResponse.json({ error: msg }, { status: code });
  }
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) return rollback('Online payments are not configured yet. Please use Cash on Delivery.', 503);
  const rz = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${keyId}:${secret}`).toString('base64'), 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(result.total * 100), currency: 'INR', receipt: result.orderNumber }) });
  if (!rz.ok) return rollback('Payment gateway unavailable', 502);
  const rzo = await rz.json();
  await db.collection('payments').add({ orderId: result.orderId, userId: user.uid, gateway: 'razorpay', gatewayOrderId: rzo.id, gatewayPaymentId: null, amount: result.total, status: 'pending', createdAt: FieldValue.serverTimestamp() });
  return NextResponse.json({ keyId, amount: rzo.amount, razorpayOrderId: rzo.id, orderNumber: result.orderNumber, orderId: result.orderId });
}
