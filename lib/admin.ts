import 'server-only';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function init() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
  const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  return initializeApp({ credential: cert(JSON.parse(json)) });
}
export const adminDb = () => getFirestore(init());
export const adminAuth = () => getAuth(init());
// Verifies the Firebase ID token sent by the browser as "Authorization: Bearer <token>"
export async function requireUser(req: Request) {
  const h = req.headers.get('authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!t) return null;
  try { return await adminAuth().verifyIdToken(t); } catch { return null; }
}
