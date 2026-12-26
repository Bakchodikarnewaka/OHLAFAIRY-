// Referral (affiliate) code captured from ?ref=CODE, valid 30 days, last click wins
const KEY = 'olf_ref';
export function saveRef(code: string) { try { localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() })); } catch {} }
export function getRef(): string | undefined {
  try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (r && Date.now() - r.at < 30 * 864e5) return r.code; } catch {}
  return undefined;
}
