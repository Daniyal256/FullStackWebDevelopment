import React, { useEffect, useState } from 'react';
import { draftKey, emptyCart, money, read, request, save } from './store';
import { EmptyCart, Field, Loading, OrderSummary } from './components';
export default function Checkout({shop, review}) {
  const { session, cart, setCart, cartId, loading, notify } = shop;
  const [delivery, setDelivery] = useState(() => read(draftKey(session))?.delivery || {
    name:session.user.name, phone:session.user.phone, address:'', city:'Islamabad', postal:''
  });
  const [busy, setBusy] = useState(false), [order, setOrder] = useState(null);
  useEffect(() => {
    if (review && !read(draftKey(session))) location.replace('checkout.html');
  }, []);
  function change(event) {
    const next = {...delivery,[event.target.name]:event.target.value};
    setDelivery(next); save(draftKey(session), {delivery:next,paymentMethod:'COD'});
  }
  function proceed(event) {
    event.preventDefault();
    if (Object.entries(delivery).some(([key,value])=>key !== 'postal' && !value?.trim())) {
      notify('Enter a name, phone, address, and city.', true); return;
    }
    const clean = Object.fromEntries(Object.entries(delivery).filter(([key,value])=>key !== 'postal' || value.trim()).map(([key,value])=>[key,value.trim()]));
    save(draftKey(session), {delivery:clean,paymentMethod:'COD'}); location.href = 'review-order.html';
  }
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await request('/orders', 'POST', read(draftKey(session)), cartId);
      setOrder(result); setCart(emptyCart); localStorage.removeItem(draftKey(session));
    } catch (error) { notify(error.message, true); }
    finally { setBusy(false); }
  }
  if (order) return <div className="container py-5"><div className="border bg-white rounded-4 p-5 text-center" role="status"><i className="bi bi-check-circle text-success display-3"/><h1 className="mt-3 fs-2">Order confirmed!</h1><p>Thank you, {order.delivery.name}! Your order #{order.id} has been confirmed.</p><p>Total: <strong>{money(order.total)}</strong> · Cash on Delivery</p><p>{order.delivery.address}, {order.delivery.city}</p><p>Estimated delivery: 2–4 days</p><a href="index.html" className="btn btn-p">Continue Shopping</a></div></div>;
  if (loading) return <Loading/>;
  if (!cart.items.length) return <EmptyCart/>;
  return <div className="container py-5"><h1 className="fs-2 fw-bold mb-4">{review ? 'Review Your Order' : 'Checkout'}</h1><div className="row g-4"><div className="col-lg-7"><div className="border bg-white rounded-4 p-4"><h2 className="fs-4">Delivery Details</h2>
    {review ? <><dl>{['name','phone','address','city','postal'].filter(key=>delivery[key]).map(key=><React.Fragment key={key}><dt className="text-capitalize">{key}</dt><dd>{delivery[key]}</dd></React.Fragment>)}</dl><p>Payment: Cash on Delivery</p><a href="checkout.html">Edit delivery details</a></> : <form onSubmit={proceed}>
      {[['name','Full Name'],['phone','Phone'],['address','Address'],['city','City'],['postal','Postal Code (optional)']].map(([name,label])=><Field key={name} name={name} label={label} value={delivery[name]} onChange={change} required={name !== 'postal'} type={name === 'phone' ? 'tel' : 'text'}/>)}
      <h3 className="fs-5">Payment Method</h3><label className="d-block mb-2"><input type="radio" checked readOnly name="payment"/> Cash on Delivery</label><label className="text-secondary d-block mb-4"><input type="radio" disabled name="payment"/> Online payment (unavailable)</label><button className="btn btn-p" type="submit">Review Order</button></form>}
    </div></div><div className="col-lg-5"><OrderSummary cart={cart} showItems>{review && <button className="btn btn-p w-100" disabled={busy} onClick={confirm}>{busy ? 'Placing order…' : 'Confirm Order'}</button>}</OrderSummary></div></div></div>;
}
