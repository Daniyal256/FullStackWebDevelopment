import React from 'react';
import { money } from './store';
export function Header({shop}) {
  const { session, cart, logout } = shop;
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  return <nav className="bg-white border-bottom py-3"><div className="container d-flex align-items-center justify-content-between gap-3 flex-wrap">
    <a className="fw-bold fs-4 text-dark text-decoration-none" href="index.html"><i className="bi bi-bag-heart-fill me-2" style={{color:'var(--p)'}}/>ShopEase</a>
    <div className="d-flex align-items-center gap-3"><a href="index.html#popular" className="text-dark">Shop</a><a href="cart.html" className="btn btn-op">My Cart ({count})</a>
    {session ? <button className="btn btn-outline-secondary btn-sm" onClick={logout}>Logout ({session.user.name})</button> : <a href="login.html" className="btn btn-p">Login</a>}</div>
  </div></nav>;
}
export function Notice({shop}) {
  const { message, setMessage } = shop;
  return message && <div role={message.error ? 'alert' : 'status'} className={`notice alert alert-${message.error ? 'danger' : 'success'} d-flex justify-content-between gap-3 m-3`}>
    {message.text}<button aria-label="Dismiss message" className="btn-close" onClick={() => setMessage(null)}/></div>;
}
export function Footer() {
  return <footer className="border-top py-4 text-secondary"><div className="container d-flex justify-content-between flex-wrap gap-3"><span>© 2026 ShopEase Pakistan. All rights reserved.</span><a href="index.html">Continue shopping</a></div></footer>;
}
export function OrderSummary({cart, children, showItems = false}) {
  return <aside className="bg-white border rounded-4 p-4"><h4>Order Summary</h4>
    {showItems && cart.items.map(item => <div className="d-flex justify-content-between gap-3 border-bottom py-3" key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{money(item.lineTotal)}</strong></div>)}
    <div className="d-flex justify-content-between py-3"><span>Subtotal ({cart.items.reduce((sum,i)=>sum+i.quantity,0)} items)</span><span>{money(cart.subtotal)}</span></div>
    <div className="d-flex justify-content-between pb-3"><span>Delivery</span><span>{cart.shipping ? money(cart.shipping) : 'Free'}</span></div>
    <div className="d-flex justify-content-between border-top py-3 fw-bold"><span>Total</span><span>{money(cart.total)}</span></div>{children}</aside>;
}
export function Field({label, name, value, onChange, ...props}) {
  return <div className="mb-3"><label htmlFor={name} className="form-label fw-semibold">{label}</label><input id={name} name={name} className="form-control" value={value || ''} onChange={onChange} {...props}/></div>;
}
export function Loading() { return <p role="status" className="container py-5">Loading ShopEase…</p>; }
export function EmptyCart() { return <div className="text-center py-5"><h3>Your cart is empty</h3><p>Add something you love to get started.</p><a className="btn btn-p" href="index.html#popular">Explore products</a></div>; }
