import React, { useState } from 'react';
import { Field } from './components';
export default function Auth({shop, signup}) {
  const { authenticate, notify } = shop;
  const [values, setValues] = useState({name:'',phone:'',identifier:'',password:'',confirm:''});
  const [busy, setBusy] = useState(false);
  const next = new URLSearchParams(location.search).get('next') === 'checkout.html';
  const change = e => setValues({...values,[e.target.name]:e.target.value});
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    if (signup && values.password !== values.confirm) { notify('Passwords do not match', true); return; }
    setBusy(true);
    try {
      await authenticate(signup ? {name:values.name.trim(),phone:values.phone.trim(),email:values.identifier.trim().toLowerCase(),password:values.password} : {identifier:values.identifier.trim().toLowerCase(),password:values.password}, signup);
      location.href = next ? 'checkout.html' : 'index.html';
    } catch (error) { notify(error.message, true); setBusy(false); }
  }
  const other = `${signup ? 'login' : 'signup'}.html${next ? '?next=checkout.html' : ''}`;
  return <div className="container py-5"><div className="bg-white border rounded-4 p-4 p-md-5 mx-auto" style={{maxWidth:500}}><h1 className="fs-3 fw-bold">{signup ? 'Create your account' : 'Welcome back'}</h1>
    {next && <p role="status">Log in or sign up to continue checkout. Your cart is saved.</p>}
    <form onSubmit={submit}><fieldset disabled={busy}>
      {signup && <><Field label="Full Name" name="name" value={values.name} onChange={change} autoComplete="name" maxLength={256} required/><Field label="Phone" name="phone" value={values.phone} onChange={change} autoComplete="tel" type="tel" maxLength={256} required/></>}
      <Field label={signup ? 'Email' : 'Email or Phone'} name="identifier" value={values.identifier} onChange={change} type={signup ? 'email' : 'text'} autoComplete="username" maxLength={256} required/>
      <Field label="Password" name="password" value={values.password} onChange={change} type="password" minLength={signup ? 8 : undefined} maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'} required/>
      {signup && <Field label="Confirm Password" name="confirm" value={values.confirm} onChange={change} type="password" autoComplete="new-password" required/>}
      <button className="btn btn-p w-100" type="submit">{busy ? 'Please wait…' : signup ? 'Sign Up' : 'Login'}</button></fieldset></form><p className="mt-3 mb-0">{signup ? 'Already registered?' : 'New to ShopEase?'} <a href={other}>{signup ? 'Login' : 'Create an account'}</a></p>
  </div></div>;
}
