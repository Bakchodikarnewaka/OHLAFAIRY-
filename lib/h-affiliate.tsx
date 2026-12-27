import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, requireUser } from '@/lib/firebase/admin';

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rnd = (n: number) => Array.from({ length: n }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');

export async function POST(req: Request) {
  let db; try { db = adminDb(); } catch { return NextResponse.json({ error: 'Server not configured' }, { status: 503 }); }
  const b: any = await req.json().catch(() => null); if (!b) return NextResponse.json({ error: 'Invalid' }, { status: 400 });

  if (b.action === 'click') { // public: counts a visit on a referral link
    const code = String(b.code || '').toUpperCase();
    if (/^[A-Z0-9]{4,20}$/.test(code)) { const ref = db.doc(`refCodes/${code}`); if ((await ref.get()).exists) await ref.update({ clicks: FieldValue.increment(1) }); }
    return NextResponse.json({ ok: true });
  }
  const user = await requireUser(req); if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  if (b.action === 'code') { // creates (once) a short readable code like SAIFX7K for this user
    const uref = db.doc(`users/${user.uid}`); const ud = (await uref.get()).data() || {};
    let code: string | undefined = ud.refCode;
    if (!code) {
      const base = String(ud.fullName || user.email?.split('@')[0] || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 5) || 'OLF';
      for (let i = 0; i < 8 && !code; i++) {
        const c = base + rnd(i > 3 ? 4 : 3);
        try { await db.doc(`refCodes/${c}`).create({ uid: user.uid, clicks: 0, createdAt: FieldValue.serverTimestamp() }); code = c; } catch {}
      }
      if (!code) return NextResponse.json({ error: 'Could not create code' }, { status: 500 });
      await uref.set({ refCode: code }, { merge: true });
    }
    const cs = (await db.doc(`refCodes/${code}`).get()).data();
    return NextResponse.json({ code, clicks: cs?.clicks || 0 });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
