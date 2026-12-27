'use client';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
import Uploader from '@/components/Uploader';
export default function SitePage() {
  const { role } = useAuth(); const [home, setHome] = useState<any>({}); const [ship, setShip] = useState<any>({ flat: 79, freeAbove: 999 }); const [seller, setSeller] = useState<any>({});
  const [cod, setCod] = useState<any>({ enabled: true, extraCharge: 50, min: 300, max: 10000, blockedPincodes: [] }); const [msg, setMsg] = useState('');
  useEffect(() => { (async () => {
    setHome((await getDoc(doc(db, 'settings', 'home'))).data() ?? {});
    if (role === 'owner') {
      const [s, c, se] = await Promise.all([getDoc(doc(db, 'settings', 'shipping')), getDoc(doc(db, 'settings', 'cod')), getDoc(doc(db, 'settings', 'seller'))]);
      if (s.exists()) setShip(s.data()); if (c.exists()) setCod(c.data()); if (se.exists()) setSeller(se.data());
    }
  })().catch((e) => setMsg(e.message)); }, [role]);
  const run = async (fn: () => Promise<void>) => { try { await fn(); setMsg('Saved ✓'); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e: any) { setMsg(e.message); } };
  const H = (k: string, ph: string) => <input className="input" placeholder={ph} value={home[k] ?? ''} onChange={(e) => setHome({ ...home, [k]: e.target.value })} />;
  const N = (label: string, obj: any, set: (v: any) => void, k: string) => <label className="text-xs block">{label}<input type="number" className="input" value={obj[k] ?? ''} onChange={(e) => set({ ...obj, [k]: Number(e.target.value) })} /></label>;
  const T = (ph: string, k: string) => <input className="input" placeholder={ph} value={seller[k] ?? ''} onChange={(e) => setSeller({ ...seller, [k]: e.target.value })} />;
  return (
    <div className="space-y-10 max-w-xl"><h1 className="font-display text-3xl">Site & Settings</h1>{msg && <p className="text-sm bg-white/60 border border-silver px-3 py-2">{msg}</p>}
      <section className="space-y-3"><h2 className="font-display text-xl">Homepage hero</h2>
        {H('heroTitle', 'Heading')}{H('heroSubtitle', 'Small line above heading')}{H('heroVideoUrl', 'Hero video URL (Cloudinary / .mp4)')}{H('heroPosterUrl', 'Poster / fallback image URL')}
        <div className="flex gap-3 flex-wrap"><Uploader label="🎬 Upload hero video" accept="video/*" onDone={(u) => setHome({ ...home, heroVideoUrl: u[0] })} /><Uploader label="📷 Upload hero image" accept="image/*" onDone={(u) => setHome({ ...home, heroPosterUrl: u[0] })} /></div>
        <p className="text-xs">Upload ke baad neeche <b>Save hero</b> dabana zaroori hai. Khali chhodoge to cinematic default hero dikhega.</p>
        <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'home'), home, { merge: true }))}>Save hero</button></section>
      {role === 'owner' && <>
        <section className="space-y-3"><h2 className="font-display text-xl">Affiliate commission</h2>
          <label className="text-xs block">Commission % (delivered order value pe)<input type="number" min={0} max={50} className="input" value={home.affiliatePercent ?? 5} onChange={(e) => setHome({ ...home, affiliatePercent: Number(e.target.value) })} /></label>
          <label className="text-xs block">Dost ko discount % (referral link se pehle order pe; 0 = off)<input type="number" min={0} max={50} className="input" value={home.friendDiscountPercent ?? 0} onChange={(e) => setHome({ ...home, friendDiscountPercent: Number(e.target.value) })} /></label>
          <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'home'), { affiliatePercent: Number(home.affiliatePercent ?? 5), friendDiscountPercent: Number(home.friendDiscountPercent ?? 0) }, { merge: true }))}>Save affiliate settings</button></section>
        <section className="space-y-3"><h2 className="font-display text-xl">Seller / pickup address (shipping label pe)</h2>
          {T('Business / seller name', 'name')}{T('Phone', 'phone')}{T('Address line', 'line1')}{T('City', 'city')}{T('State', 'state')}{T('PIN code', 'pin')}{T('GSTIN (optional)', 'gstin')}
          <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'seller'), seller))}>Save seller address</button></section>
        <section className="space-y-3"><h2 className="font-display text-xl">Shipping</h2>
          {N('Flat charge (₹)', ship, setShip, 'flat')}{N('Free shipping above (₹)', ship, setShip, 'freeAbove')}
          <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'shipping'), ship))}>Save shipping</button></section>
        <section className="space-y-3"><h2 className="font-display text-xl">Cash on Delivery</h2>
          <label className="text-sm"><input type="checkbox" checked={!!cod.enabled} onChange={(e) => setCod({ ...cod, enabled: e.target.checked })} /> COD enabled</label>
          {N('Extra COD charge (₹)', cod, setCod, 'extraCharge')}{N('Min order (₹)', cod, setCod, 'min')}{N('Max order (₹)', cod, setCod, 'max')}
          <label className="text-xs block">Blocked PIN codes (comma separated)<input className="input" value={(cod.blockedPincodes || []).join(',')} onChange={(e) => setCod({ ...cod, blockedPincodes: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} /></label>
          <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'cod'), cod))}>Save COD</button></section></>}
    </div>
  );
}
