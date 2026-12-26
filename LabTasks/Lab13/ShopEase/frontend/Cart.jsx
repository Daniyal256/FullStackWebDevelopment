import React, { useState } from 'react';
import { money } from './store';
import { EmptyCart, Loading, OrderSummary } from './components';
function Quantity({shop, item}) {
  const { busy, mutateCart } = shop;
  const [value, setValue] = useState(String(item.quantity));
  async function commit(event) {
    event.preventDefault();
    if (!await mutateCart(`/cart/items/${item.productId}`, 'PATCH', {quantity:Number(value)})) setValue(String(item.quantity));
  }
  return <form onSubmit={commit} className="d-flex gap-2"><input className="form-control quantity" type="number" min="1" max="99" required value={value} disabled={busy} onChange={e=>setValue(e.target.value)} aria-label={`Quantity for ${item.name}`}/><button className="btn btn-outline-secondary btn-sm" disabled={busy || Number(value) === item.quantity}>Update</button></form>;
}
export default function Cart({shop, editing}) {
  const { cart, loading, busy, mutateCart, refreshCart } = shop;
  if (loading) return <Loading/>;
  return <div className="container py-5"><h1 className="fs-2 fw-bold">{editing ? 'Edit Cart' : 'Shopping Cart'}</h1>
    {!cart.items.length ? <><EmptyCart/><button className="btn btn-outline-secondary" onClick={refreshCart}>Refresh cart</button></> : <div className="row g-4 mt-2"><div className="col-lg-8"><div className="table-responsive bg-white border rounded-4"><table className="table align-middle mb-0"><thead><tr><th className="p-3">Product</th><th>Price</th><th>Quantity</th><th>Total</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>{cart.items.map(item=><tr key={item.productId}><td className="p-3"><div className="d-flex gap-3 align-items-center">{item.imageUrl && <img src={item.imageUrl} className="cart-image" alt={item.name}/>}<span>{item.name}</span></div></td><td>{money(item.price)}</td><td><Quantity shop={shop} key={`${item.productId}-${item.quantity}`} item={item}/></td><td>{money(item.lineTotal)}</td><td><button className="btn btn-link text-danger" disabled={busy} onClick={()=>mutateCart(`/cart/items/${item.productId}`, 'DELETE')} aria-label={`Remove ${item.name}`}>Remove</button></td></tr>)}</tbody></table></div><div className="d-flex gap-3 mt-3"><a href="index.html#popular">Continue shopping</a><a href={editing ? 'cart.html' : 'edit-cart.html'}>{editing ? 'Done editing' : 'Edit cart'}</a></div></div><div className="col-lg-4"><OrderSummary cart={cart}><a className="btn btn-p w-100" href="checkout.html">Proceed to Checkout</a><p className="small text-secondary mt-3 mb-0">Free delivery on orders of Rs. 2,000 or more.</p></OrderSummary></div></div>}
  </div>;
}
