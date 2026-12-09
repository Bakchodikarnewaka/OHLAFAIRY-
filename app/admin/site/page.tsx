'use client';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/components/AuthProvider';
export default function SitePage() {
  const { role } = useAuth(); const [home, setHome] = useState<any>({}); const [ship, setShip] = useState<any>({ flat: 79, freeAbove: 999 });
  const [cod, setCod] = useState<any>({ enabled: true, extraCharge: 50, min: 300, max: 10000, blockedPincodes: [] }); const [msg, setMsg] = useState('');
  useEffect(() => { (async () => {
    setHome((await getDoc(doc(db, 'settings', 'home'))).data() ?? {});
    if (role === 'owner') { const s = await getDoc(doc(db, 'settings', 'shipping')); if (s.exists()) setShip(s.data()); const c = await getDoc(doc(db, 'settings', 'cod')); if (c.exists()) setCod(c.data()); }
  })().catch((e) => setMsg(e.message)); }, [role]);
  const run = async (fn: () => Promise<void>) => { try { await fn(); setMsg('Saved ✓'); } catch (e: any) { setMsg(e.message); } };
  const H = (k: string, ph: string) => <input className="input" placeholder={ph} value={home[k] ?? ''} onChange={(e) => setHome({ ...home, [k]: e.target.value })} />;
  return (
    <div className="space-y-10 max-w-xl"><h1 className="font-display text-3xl">Site & Settings</h1>{msg && <p className="text-sm">{msg}</p>}
      <section className="space-y-3"><h2 className="font-display text-xl">Homepage hero</h2>
        {H('heroTitle', 'Heading')}{H('heroSubtitle', 'Small line above heading')}{H('heroVideoUrl', 'Hero video URL (Cloudinary / .mp4)')}{H('heroPosterUrl', 'Poster / fallback image URL')}
        <p className="text-xs text-neutral-500">Host large videos on Cloudinary or Mux and paste the link — don’t upload big videos to the database.</p>
        <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'home'), home, { merge: true }))}>Save hero</button></section>
      {role === 'owner' && <>
        <section className="space-y-3"><h2 className="font-display text-xl">Shipping</h2>
          <label className="text-xs">Flat charge (₹)<input type="number" className="input" value={ship.flat} onChange={(e) => setShip({ ...ship, flat: Number(e.target.value) })} /></label>
          <label className="text-xs">Free shipping above (₹)<input type="number" className="input" value={ship.freeAbove} onChange={(e) => setShip({ ...ship, freeAbove: Number(e.target.value) })} /></label>
          <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'shipping'), ship))}>Save shipping</button></section>
        <section className="space-y-3"><h2 className="font-display text-xl">Cash on Delivery</h2>
          <label className="text-sm"><input type="checkbox" checked={!!cod.enabled} onChange={(e) => setCod({ ...cod, enabled: e.target.checked })} /> COD enabled</label>
          <label className="text-xs">Extra COD charge (₹)<input type="number" className="input" value={cod.extraCharge} onChange={(e) => setCod({ ...cod, extraCharge: Number(e.target.value) })} /></label>
          <label className="text-xs">Min order (₹)<input type="number" className="input" value={cod.min} onChange={(e) => setCod({ ...cod, min: Number(e.target.value) })} /></label>
          <label className="text-xs">Max order (₹)<input type="number" className="input" value={cod.max} onChange={(e) => setCod({ ...cod, max: Number(e.target.value) })} /></label>
          <label className="text-xs">Blocked PIN codes (comma separated)<input className="input" value={(cod.blockedPincodes || []).join(',')} onChange={(e) => setCod({ ...cod, blockedPincodes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></label>
          <button className="btn" onClick={() => run(() => setDoc(doc(db, 'settings', 'cod'), cod))}>Save COD</button></section></>}
    </div>
  );
}
