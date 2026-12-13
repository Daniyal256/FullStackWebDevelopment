import React, { useEffect, useState } from 'react';
import { emptyCart, getCartId, read, request, save } from './store';
import { createRoot } from 'react-dom/client';
import { Header, Footer, Notice } from './components';
import Home from './Home';
import Cart from './Cart';
import Auth from './Auth';
import Checkout from './Checkout';
import './styles.css';
function App() {
  const [session, setSession] = useState(() => read('shopease.localSession'));
  const [cart, setCart] = useState(emptyCart);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const cartId = getCartId(session);
  const notify = (text, error = false) => setMessage({ text, error });
  async function refreshCart() {
    setLoading(true);
    try { setCart(await request('/cart', 'GET', undefined, cartId)); }
    catch (error) { notify(error.message, true); }
    finally { setLoading(false); }
  }
  useEffect(() => { refreshCart(); }, [cartId]);
  async function mutateCart(path, method, body) {
    if (busy) return false;
    setBusy(true);
    try { setCart(await request(path, method, body, cartId)); return true; }
    catch (error) { notify(error.message, true); return false; }
    finally { setBusy(false); }
  }
  async function authenticate(values, signup) {
    const result = await request(`/auth/${signup ? 'signup' : 'login'}`, 'POST', values);
    const guest = read('shopease.guestCartId');
    if (guest) await request('/cart/merge', 'POST', {guestCartId: guest, userCartId: result.user.id});
    save('shopease.localSession', result);
    localStorage.removeItem('shopease.guestCartId');
    setSession(result);
  }
  function logout() {
    localStorage.removeItem('shopease.localSession'); setSession(null);
    location.href = 'index.html';
  }
  // Pass shared state and actions to child components through props.
  const shop = {session, cart, setCart, cartId, loading, busy, message, setMessage,
    notify, mutateCart, authenticate, logout, refreshCart};
  const page = location.pathname.split('/').pop() || 'index.html';
  let content;
  if (page === 'login.html' || page === 'signup.html') content = <Auth shop={shop} signup={page === 'signup.html'}/>;
  else if (page === 'cart.html' || page === 'edit-cart.html') content = <Cart shop={shop} editing={page === 'edit-cart.html'}/>;
  else if (page === 'checkout.html' || page === 'review-order.html') {
    if (!session) { location.replace('login.html?next=checkout.html'); return null; }
    content = <Checkout shop={shop} review={page === 'review-order.html'}/>;
  } else content = <Home shop={shop}/>;
  return <><Header shop={shop}/><main><Notice shop={shop}/>{content}</main><Footer/></>;
}
createRoot(document.getElementById('root')).render(<App/>);
