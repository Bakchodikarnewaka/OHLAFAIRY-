'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, isSignInWithEmailLink, RecaptchaVerifier, sendPasswordResetEmail, sendSignInLinkToEmail, signInWithEmailAndPassword, signInWithEmailLink, signInWithPhoneNumber, updateProfile, type ConfirmationResult } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, getAuthClient } from '@/lib/firebase/client';
type Mode = 'password' | 'phone' | 'link';
const friendly = (e: any) => {
  const c = String(e?.code || '');
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Wrong email or password';
  if (c.includes('email-already-in-use')) return 'This email is already registered. Please login.';
  if (c.includes('weak-password')) return 'Password must be at least 6 characters';
  if (c.includes('invalid-phone')) return 'Invalid mobile number';
  if (c.includes('invalid-verification-code') || c.includes('invalid-code')) return 'Wrong OTP';
  if (c.includes('too-many-requests')) return 'Too many attempts. Try again later.';
  if (c.includes('unauthorized-domain')) return 'This domain is not authorised in Firebase Auth settings.';
  return e?.message || 'Something went wrong';
};
export default function Login() {
  const r = useRouter(); const auth = getAuthClient();
  const [mode, setMode] = useState<Mode>('password'); const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [otp, setOtp] = useState('');
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const conf = useRef<ConfirmationResult | null>(null); const verifier = useRef<RecaptchaVerifier | null>(null);
  const next = () => { const n = new URLSearchParams(location.search).get('next'); r.replace(n && n.startsWith('/') && !n.startsWith('//') ? n : '/account'); };
  useEffect(() => {
    if (isSignInWithEmailLink(auth, location.href)) {
      const e = localStorage.getItem('olf_email') || prompt('Confirm your email to finish login') || '';
      signInWithEmailLink(auth, e, location.href).then(() => { localStorage.removeItem('olf_email'); next(); }).catch((x) => setMsg(friendly(x)));
    }
  }, []);
  async function go() {
    setMsg(''); setBusy(true);
    try {
      if (mode === 'password') {
        if (signup) {
          if (!name.trim()) throw { message: 'Enter your full name' };
          const c = await createUserWithEmailAndPassword(auth, email, pw); await updateProfile(c.user, { displayName: name.trim() });
          await setDoc(doc(db, 'users', c.user.uid), { fullName: name.trim(), email, mobile: '', avatarUrl: '', createdAt: serverTimestamp() }, { merge: true });
        } else await signInWithEmailAndPassword(auth, email, pw);
        next();
      } else if (mode === 'link') {
        await sendSignInLinkToEmail(auth, email, { url: location.origin + '/login', handleCodeInApp: true }); localStorage.setItem('olf_email', email); setMsg('Login link sent. Open it from your email.');
      } else if (!conf.current) {
        if (!/^[6-9]\d{9}$/.test(phone)) throw { message: 'Enter a valid 10-digit mobile number' };
        verifier.current?.clear(); verifier.current = new RecaptchaVerifier(auth, 'recaptcha', { size: 'invisible' });
        conf.current = await signInWithPhoneNumber(auth, '+91' + phone, verifier.current); setMsg('OTP sent.');
      } else { await conf.current.confirm(otp); next(); }
    } catch (e: any) { setMsg(friendly(e)); if (mode === 'phone' && !conf.current) { verifier.current?.clear(); verifier.current = null; } }
    setBusy(false);
  }
  async function reset() { if (!email) return setMsg('Enter your email first'); try { await sendPasswordResetEmail(auth, email); setMsg('Password reset link sent.'); } catch (e) { setMsg(friendly(e)); } }
  const label = mode === 'password' ? (signup ? 'Sign Up' : 'Login') : mode === 'link' ? 'Send Login Link' : conf.current ? 'Verify OTP' : 'Send OTP';
  return (
    <div className="mx-auto max-w-sm px-4 py-16 space-y-4">
      <h1 className="font-display text-3xl tracking-widest">{signup && mode === 'password' ? 'Create Account' : 'Login'}</h1>
      <div className="flex gap-2 text-xs uppercase">{([['password', 'Password'], ['phone', 'Mobile OTP'], ['link', 'Email link']] as [Mode, string][]).map(([m, l]) =>
        <button key={m} onClick={() => { setMode(m); conf.current = null; setMsg(''); }} className={`px-2 py-1 border transition ${m === mode ? 'bg-ink text-ivory' : 'border-silver'}`}>{l}</button>)}</div>
      {signup && mode === 'password' && <input className="input" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />}
      {mode === 'phone' ? <input className="input" placeholder="10-digit mobile" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} />
        : <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />}
      {mode === 'password' && <input className="input" type="password" placeholder="Password (min 6)" value={pw} onChange={(e) => setPw(e.target.value)} />}
      {mode === 'phone' && conf.current && <input className="input" placeholder="Enter OTP" inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} />}
      <div id="recaptcha" />
      <button disabled={busy} className="btn w-full" onClick={go}>{busy ? 'Please wait…' : label}</button>
      {msg && <p className="text-sm">{msg}</p>}
      {mode === 'password' && <div className="flex justify-between text-xs underline"><button onClick={() => setSignup(!signup)}>{signup ? 'I have an account' : 'Create account'}</button><button onClick={reset}>Forgot password?</button></div>}
    </div>
  );
}
