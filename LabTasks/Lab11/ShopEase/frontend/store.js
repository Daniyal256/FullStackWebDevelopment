export const money = value => `Rs. ${Number(value).toLocaleString('en-PK')}`;
export const emptyCart = { items: [], subtotal: 0, shipping: 0, total: 0 };
export function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
export function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
export function getCartId(session) {
  if (session?.user?.id) return session.user.id;
  let id = read('shopease.guestCartId');
  if (!id) { id = `guest-${crypto.randomUUID()}`; save('shopease.guestCartId', id); }
  return id;
}
export const draftKey = session => `shopease.checkout.${session.user.id}`;
export async function request(path, method = 'GET', body, cartId) {
  const url = cartId ? `${path}?cartId=${encodeURIComponent(cartId)}` : path;
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(Array.isArray(result.message) ? result.message.join(', ') : result.message || 'Request failed');
  return result;
}
export function filterProducts(products, query, category, sort) {
  const filtered = products.filter(p => (!category || p.category === category) &&
    `${p.name} ${p.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  return filtered.sort((a, b) => sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : a.name.localeCompare(b.name));
}
