export type CartItem = { productId: string; variantId: string; qty: number };
export function readCart(): CartItem[] { try { return JSON.parse(localStorage.getItem('olf_cart') || '[]'); } catch { return []; } }
export function writeCart(c: CartItem[]) { localStorage.setItem('olf_cart', JSON.stringify(c)); window.dispatchEvent(new Event('olf-cart')); }
