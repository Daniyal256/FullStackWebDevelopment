const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { once } = require('node:events');
const { createServer } = require('node:http');
const { JSDOM } = require('jsdom');
const source = fs.readFileSync('assets/js/app.js', 'utf8');
const products = [{id:'1',name:'Headphones',price:8999,category:'audio',stock:5},
  {id:'2',name:'Watch',price:13500,category:'wearables',stock:0}];
const empty = {items:[],subtotal:0,shipping:0,total:0};
const full = {items:[{productId:'1',name:'Headphones',price:8999,quantity:1,lineTotal:8999}],subtotal:8999,shipping:0,total:8999};
async function until(check) {
  for (let i=0;i<100;i++) { if (check()) return; await new Promise(resolve=>setTimeout(resolve,10)); }
  assert.ok(check(), 'React did not render the expected state');
}
async function browser(page, {session, draft, handler} = {}) {
  const calls = [];
  const server = createServer(async (request, response) => {
    let rawBody = '';
    request.setEncoding('utf8');
    for await (const chunk of request) rawBody += chunk;
    const { url, method, headers } = request;
    const options = { method, headers, body: rawBody ? JSON.parse(rawBody) : undefined };
    calls.push({ url, ...options });
    const result = handler ? handler(url, options) : url === '/products' ? products : url === '/categories' ? ['audio','wearables'] : empty;
    response.writeHead(result.error ? 409 : 200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(result.error ? { message: result.error } : result));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const dom = new JSDOM('<div id="root"></div>', {
    url: `http://127.0.0.1:${server.address().port}/${page}`,
    runScripts: 'outside-only',
  });
  const w = dom.window;
  function close() {
    w.close();
    server.close();
  }
  if (session) w.localStorage.setItem('shopease.localSession',JSON.stringify(session));
  if (draft) w.localStorage.setItem(`shopease.checkout.${session.user.id}`,JSON.stringify(draft));
  try {
    w.eval(source);
    await until(()=>w.document.querySelector('main'));
    return {w, calls, close, text:()=>w.document.body.textContent};
  } catch (error) {
    close();
    throw error;
  }
}
function change(w, input, value) {
  const prototype = input.tagName === 'SELECT' ? w.HTMLSelectElement.prototype : w.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype,'value').set.call(input,value);
  input.dispatchEvent(new w.Event(input.tagName === 'SELECT' ? 'change' : 'input',{bubbles:true}));
}
test('React renders products, filters results and adds to a persistent guest cart', async () => {
  const b = await browser('index.html',{handler:(url,options)=>url === '/products' ? products : url === '/categories' ? ['audio','wearables'] : options.method === 'POST' ? full : empty});
  try {
    await until(()=>b.w.document.querySelectorAll('.pcard').length === 2);
    const guest = b.w.localStorage.getItem('shopease.guestCartId');
    assert.match(JSON.parse(guest),/^guest-/);
    assert.equal(b.w.document.querySelectorAll('.pcard button')[1].disabled,true);
    change(b.w,b.w.document.querySelector('#search'),'Headphones');
    await until(()=>b.w.document.querySelectorAll('.pcard').length === 1);
    b.w.document.querySelector('.pcard button').click();
    await until(()=>b.text().includes('My Cart (1)'));
    assert.ok(b.text().includes('Headphones added to cart.'));
    const added = b.calls.find(c=>c.method === 'POST');
    assert.match(added.headers['content-type'], /^application\/json\b/);
    assert.equal(added.body.productId,'1');
    assert.ok(added.url.includes(encodeURIComponent(JSON.parse(guest))));
    change(b.w,b.w.document.querySelector('#search'),'missing');
    await until(()=>b.text().includes('No products match'));
  } finally { b.close(); }
});
test('cart updates quantities and removes items using React state', async () => {
  const b = await browser('cart.html',{handler:(url,options)=>options.method === 'DELETE' ? empty : options.method === 'PATCH' ? {...full,items:[{...full.items[0],quantity:2,lineTotal:17998}],subtotal:17998,total:17998} : full});
  try {
    await until(()=>b.w.document.querySelector('input[type=number]'));
    change(b.w,b.w.document.querySelector('input'),'2');
    await until(()=>!b.w.document.querySelector('form button').disabled);
    b.w.document.querySelector('form').dispatchEvent(new b.w.Event('submit',{bubbles:true,cancelable:true}));
    await until(()=>b.text().includes('My Cart (2)'));
    assert.equal(b.calls.find(c=>c.method === 'PATCH').body.quantity,2);
    b.w.document.querySelector('[aria-label="Remove Headphones"]').click();
    await until(()=>b.text().includes('Your cart is empty'));
    assert.ok(b.text().includes('My Cart (0)'));
  } finally { b.close(); }
});
test('failed cart mutations display the API error and preserve cart state', async () => {
  const b = await browser('cart.html',{handler:(url,options)=>options.method === 'DELETE' ? {error:'Unable to remove item'} : full});
  try {
    await until(()=>b.w.document.querySelector('[aria-label="Remove Headphones"]'));
    b.w.document.querySelector('[aria-label="Remove Headphones"]').click();
    await until(()=>b.w.document.querySelector('[role=alert]'));
    assert.ok(b.text().includes('Unable to remove item'));
    assert.ok(b.text().includes('My Cart (1)'));
  } finally { b.close(); }
});
test('signup password mismatch is validated before sending credentials', async () => {
  const b = await browser('signup.html');
  try {
    change(b.w,b.w.document.querySelector('#password'),'abcdefgh');
    change(b.w,b.w.document.querySelector('#confirm'),'different');
    await new Promise(resolve=>setTimeout(resolve,10));
    b.w.document.querySelector('form').dispatchEvent(new b.w.Event('submit',{bubbles:true,cancelable:true}));
    await until(()=>b.text().includes('Passwords do not match'));
    assert.equal(b.calls.some(c=>c.url.startsWith('/auth')),false);
  } finally { b.close(); }
});
test('failed guest merge keeps guest identity and leaves login form usable', async () => {
  const b = await browser('login.html',{handler:url=>url === '/auth/login' ? {user:{id:'user-1',name:'Ali'}} : url === '/cart/merge' ? {error:'Reduce quantity before combining carts'} : full});
  try {
    change(b.w,b.w.document.querySelector('#identifier'),'ali@example.com');
    change(b.w,b.w.document.querySelector('#password'),'abcdefgh');
    await new Promise(resolve=>setTimeout(resolve,10));
    b.w.document.querySelector('form').dispatchEvent(new b.w.Event('submit',{bubbles:true,cancelable:true}));
    await until(()=>b.text().includes('Reduce quantity'));
    assert.ok(b.w.localStorage.getItem('shopease.guestCartId'));
    assert.equal(b.w.localStorage.getItem('shopease.localSession'),null);
    assert.equal(b.w.document.querySelector('fieldset').disabled,false);
  } finally { b.close(); }
});
test('checkout controls persist delivery drafts', async () => {
  const session = {user:{id:'user-1',name:'Ali',phone:'03000000000'}};
  const b = await browser('checkout.html',{session,handler:()=>full});
  try {
    await until(()=>b.w.document.querySelector('#address'));
    change(b.w,b.w.document.querySelector('#address'),'House 12');
    await until(()=>JSON.parse(b.w.localStorage.getItem('shopease.checkout.user-1')).delivery.address === 'House 12');
    assert.equal(b.w.document.querySelector('#name').value,'Ali');
  } finally { b.close(); }
});
test('confirmation posts the draft, clears the cart and displays the actual order', async () => {
  const session = {user:{id:'user-1',name:'Ali',phone:'03000000000'}};
  const draft = {delivery:{name:'Ali',phone:'03000000000',address:'House 12',city:'Islamabad'},paymentMethod:'COD'};
  const b = await browser('review-order.html',{session,draft,handler:(url,options)=>options.method === 'POST' ? {...full,...draft,id:'order-123'} : full});
  try {
    await until(()=>[...b.w.document.querySelectorAll('button')].some(b=>b.textContent === 'Confirm Order'));
    [...b.w.document.querySelectorAll('button')].find(b=>b.textContent === 'Confirm Order').click();
    await until(()=>b.text().includes('Order confirmed!'));
    assert.ok(b.text().includes('order-123'));
    assert.ok(b.text().includes('My Cart (0)'));
    assert.equal(b.w.localStorage.getItem('shopease.checkout.user-1'),null);
    assert.deepEqual(b.calls.find(c=>c.method === 'POST').body,draft);
  } finally { b.close(); }
});
