'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import Barcode from '@/components/Barcode';
import { SITE } from '@/lib/site';
function Labels() {
  const sp = useSearchParams(); const ids = (sp.get('ids') || '').split(',').filter(Boolean).slice(0, 60);
  const [orders, setOrders] = useState<any[]>([]); const [seller, setSeller] = useState<any>({}); const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  useEffect(() => { (async () => {
    try {
      const sd = await getDoc(doc(db, 'settings', 'seller')).catch(() => null); setSeller(sd?.data() ?? {});
      const os = await Promise.all(ids.map((id) => getDoc(doc(db, 'orders', id))));
      setOrders(os.filter((s) => s.exists()).map((s) => ({ id: s.id, ...(s.data() as any) }))); setDone(true);
      if (sp.get('print') === '1') setTimeout(() => window.print(), 900);
    } catch (e: any) { setErr(e.message); }
  })(); }, [sp]);
  if (err) return <p className="p-6 text-sm text-red-700">{err}</p>; if (!done) return <p className="p-6 text-sm">Labels ban rahe hain…</p>;
  return (
    <div>
      <style>{`
        .label{width:100mm;height:150mm;padding:4mm;box-sizing:border-box;border:1.5px solid #000;font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;display:flex;flex-direction:column;gap:2.2mm;font-size:11px;page-break-after:always;break-after:page;overflow:hidden}
        .label small{font-size:8px;letter-spacing:1px;text-transform:uppercase;color:#444;display:block}
        .label .row{display:flex;justify-content:space-between;align-items:center;gap:6px}
        .label .brand{font-weight:800;font-size:15px;letter-spacing:3px}
        .label .pay{border:2px solid #000;padding:2px 8px;font-weight:800;font-size:14px}
        .label .box{border:1px solid #000;padding:2mm}
        .label .pin{font-size:20px;font-weight:800;letter-spacing:2px}
        .label table{width:100%;border-collapse:collapse;font-size:10px}.label td,.label th{border-bottom:1px solid #999;padding:1px 2px;text-align:left}
        @media screen{.sheet{display:flex;flex-wrap:wrap;gap:16px;padding:16px;justify-content:center;background:#ddd}}
        @media print{@page{size:100mm 150mm;margin:0} body *{visibility:hidden} .print-area,.print-area *{visibility:visible} .print-area{position:absolute;left:0;top:0} .sheet{display:block} .no-print{display:none!important}}
      `}</style>
      <div className="no-print p-4 flex gap-3 items-center flex-wrap bg-ivory border-b border-silver">
        <button className="btn !py-2" onClick={() => window.print()}>🖨 Print / Save as PDF</button>
        <span className="text-xs">{orders.length} label · size 4×6 inch (100×150 mm). Print dialog me "Save as PDF" chun sakte ho.</span>
        {!seller.name && <span className="text-xs text-red-700">⚠️ Admin → Site & Settings me "Seller / pickup address" bhar do, tab label pe tera address aayega.</span>}</div>
      <div className="sheet print-area">
        {orders.map((o) => { const a = o.address || {}; const hist: any[] = o.history || []; const c = [...hist].reverse().find((h) => h.awb || h.courier); const code = c?.awb || o.orderNumber; const cod = o.paymentMethod === 'cod';
          return (
            <div key={o.id} className="label">
              <div className="row"><span className="brand">{SITE.name}</span><span className="pay">{cod ? `COD ₹${o.total}` : 'PREPAID'}</span></div>
              <div className="box" style={{ flex: '0 0 auto' }}><small>Ship to</small><b style={{ fontSize: 14 }}>{a.fullName}</b>
                <div>{a.house}, {a.street}{a.landmark ? `, ${a.landmark}` : ''}</div><div>{a.city}, {a.state}</div><div className="pin">{a.pincode}</div><div>Mob: {a.mobile}</div></div>
              {(o.status === 'cancelled' || o.status === 'order_placed' || o.paymentStatus === 'failed') && <div style={{ border: '2px solid #000', textAlign: 'center', fontWeight: 800, padding: '2px', fontSize: 11 }}>⚠ NOT FOR SHIPPING — {o.status === 'cancelled' ? 'CANCELLED' : 'PAYMENT NOT DONE'}</div>}
              <Barcode value={code} />
              <div className="row"><span><small>Order</small><b>{o.orderNumber}</b></span><span style={{ textAlign: 'right' }}><small>Courier</small><b>{c?.courier || '—'}</b></span><span style={{ textAlign: 'right' }}><small>Date</small>{o.createdAt?.toDate?.().toLocaleDateString('en-IN')}</span></div>
              <table><thead><tr><th>Item</th><th>Size</th><th>Qty</th></tr></thead><tbody>{(o.items || []).map((i: any, k: number) => <tr key={k}><td>{i.name} ({i.color})</td><td>{i.size}</td><td>{i.qty}</td></tr>)}</tbody></table>
              <div className="box" style={{ marginTop: 'auto' }}><small>Return / From</small><b>{seller.name || SITE.name}</b>
                <div>{[seller.line1, seller.city, seller.state, seller.pin].filter(Boolean).join(', ') || SITE.email}</div>{seller.phone && <div>Ph: {seller.phone}</div>}{seller.gstin && <div>GSTIN: {seller.gstin}</div>}</div>
            </div>); })}
        {!orders.length && <p className="p-6">Koi order nahi mila.</p>}
      </div>
    </div>
  );
}
export default function LabelPage() { return <Suspense fallback={<p className="p-6">Loading…</p>}><Labels /></Suspense>; }
