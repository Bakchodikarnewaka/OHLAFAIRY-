import 'server-only';
import type { Firestore } from 'firebase-admin/firestore';

const t6 = () => AbortSignal.timeout(6000);

// Sends the alert to EVERY channel you configured in Vercel (all optional):
// ntfy push app, email (Resend), WhatsApp (CallMeBot), Telegram.
export async function sendAlert(title: string, text: string, link?: string) {
  const e = process.env; const jobs: Promise<any>[] = [];
  if (e.NTFY_TOPIC) jobs.push(fetch(`https://ntfy.sh/${encodeURIComponent(e.NTFY_TOPIC)}`, { method: 'POST', body: text, signal: t6(), headers: { Title: title, Priority: 'high', Tags: 'shopping_cart', ...(link ? { Click: link } : {}) } }));
  if (e.RESEND_API_KEY && e.ALERT_EMAIL) jobs.push(fetch('https://api.resend.com/emails', { method: 'POST', signal: t6(), headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'OH LA FAIRY <onboarding@resend.dev>', to: [e.ALERT_EMAIL], subject: title, text: link ? `${text}\n\n${link}` : text }) }));
  if (e.CALLMEBOT_PHONE && e.CALLMEBOT_KEY) jobs.push(fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + e.CALLMEBOT_PHONE.replace(/\D/g, ''))}&text=${encodeURIComponent(link ? `${text}\n${link}` : text)}&apikey=${encodeURIComponent(e.CALLMEBOT_KEY)}`, { signal: t6() }));
  if (e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_CHAT_ID) jobs.push(fetch(`https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', signal: t6(), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: e.TELEGRAM_CHAT_ID, text: link ? `${title}\n${text}\n${link}` : `${title}\n${text}` }) }));
  (await Promise.allSettled(jobs)).forEach((r) => { if (r.status === 'rejected') console.error('alert channel failed', r.reason); });
}

export async function notifyNewOrder(db: Firestore, orderId: string) {
  try {
    const o = (await db.doc(`orders/${orderId}`).get()).data(); if (!o) return;
    const base = process.env.NEXT_PUBLIC_SITE_URL || ''; const items = (o.items || []).map((i: any) => `• ${i.name} ${i.color}/${i.size} x${i.qty}`).join('\n');
    const pay = o.paymentMethod === 'cod' ? `COD - collect ₹${o.total}` : `PAID online ₹${o.total}`;
    await sendAlert(`New order ${o.orderNumber} - Rs ${o.total}`, `${pay}\n\n${items}\n\n${o.address?.fullName} · ${o.address?.mobile}\n${o.address?.city} ${o.address?.pincode}\n\nAccept / Reject karo 👇`, `${base}/admin/orders`);
  } catch (err) { console.error('notifyNewOrder', err); }
}
