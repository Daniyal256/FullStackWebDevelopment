import axios from 'axios';

const api = axios.create({ baseURL: '/', timeout: 10000 });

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
  try {
    const { data } = await api.request({
      url: path,
      method,
      params: cartId ? { cartId } : undefined,
      data: body,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    });
    return data;
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;
    if (error.code === 'ECONNABORTED') throw new Error('The request timed out.', { cause: error });
    if (error.code === 'ERR_NETWORK') throw new Error('Could not reach the ShopEase server.', { cause: error });

    const message = error.response?.data?.message;
    throw new Error((Array.isArray(message) ? message.join(', ') : message) || 'Request failed', { cause: error });
  }
}
export function filterProducts(products, query, category, sort) {
  const filtered = products.filter(p => (!category || p.category === category) &&
    `${p.name} ${p.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  return filtered.sort((a, b) => sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : a.name.localeCompare(b.name));
}
