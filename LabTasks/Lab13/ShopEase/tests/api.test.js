const test = require('node:test');
const assert = require('node:assert/strict');
const { NestFactory } = require('@nestjs/core');
require('dotenv/config');
const { Pool } = require('pg');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { JSDOM } = require('jsdom');
const { DatabaseService } = require('../dist/database/database.service.js');
const { AppModule } = require('../dist/app.module.js');
async function isolatedApp() {
  const schema = 'test_' + randomUUID().replaceAll('-', '');
  const admin = new Pool(process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } : {
    host: process.env.PGHOST || 'localhost', port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'ShopEase', user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD,
  });
  await admin.query(`CREATE SCHEMA "${schema}"`);
  const app = await NestFactory.create(AppModule, { logger: false });
  app.get(DatabaseService).pool.options.options = `-c search_path=${schema}`;
  return { app, cleanup: async () => {
    await app.close();
    await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
    await admin.end();
  } };
}

async function waitFor(check, message) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (check()) return;
    await delay(20);
  }
  assert.ok(check(), message);
}

test('ShopEase serves its pages and supports the lab REST API', async () => {
  const { app, cleanup } = await isolatedApp();
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();

    async function request(path, method = 'GET', body, status = 200) {
      const response = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      assert.equal(response.status, status, `${method} ${path}`);
      return response.json();
    }

    for (const page of ['/', '/index.html', '/login.html', '/signup.html', '/cart.html',
      '/edit-cart.html', '/checkout.html', '/review-order.html']) {
      const response = await fetch(base + page);
      assert.equal(response.status, 200, page);
      assert.match(await response.text(), /assets\/js\/app\.js/);
    }
    const script = await fetch(base + '/assets/js/app.js');
    assert.equal(script.status, 200);
    assert.match(script.headers.get('content-type'), /javascript/);
    const storefront = new JSDOM(await (await fetch(base + '/')).text(), {
      url: base + '/',
      runScripts: 'outside-only',
    });
    try {
      const { window } = storefront;
      window.eval(await script.text());
      await waitFor(() => window.document.querySelectorAll('.pcard').length === 8, 'The storefront should render the catalog from NestJS');
      window.document.querySelector('#featured-deal button').click();
      await waitFor(() => window.document.body.textContent.includes('My Cart (1)'), 'The storefront should display the saved cart');
      const cartId = JSON.parse(window.localStorage.getItem('shopease.guestCartId'));
      const cart = await request(`/cart?cartId=${encodeURIComponent(cartId)}`);
      assert.equal(cart.items[0].productId, '1');
      assert.equal(cart.items[0].quantity, 1);
    } finally {
      storefront.window.close();
    }
    const css = await fetch(base + '/assets/js/app.css');
    assert.equal(css.status, 200);
    assert.match(css.headers.get('content-type'), /text\/css/);
    assert.equal((await fetch(base + '/data/store.json')).status, 404);

    const credentials = {name: 'Test Shopper', email: 'test@example.com', phone: '03009998888', password: 'TestPass123!'};
    const signup = await request('/auth/signup', 'POST', credentials, 201);
    assert.equal(signup.user.email, credentials.email);
    assert.equal(signup.user.password_hash, undefined);
    const login = await request('/auth/login', 'POST', {identifier: credentials.email, password: credentials.password}, 201);
    assert.deepEqual(login, signup);
    assert.deepEqual(await request('/auth/login', 'POST', {identifier: credentials.phone, password: credentials.password}, 201), signup);
    await request('/auth/login', 'POST', {identifier: credentials.email, password: 'wrong'}, 401);
    await request('/auth/signup', 'POST', credentials, 409);
    await request('/auth/signup', 'POST', {...credentials, password: 'short'}, 400);
    await request('/auth/login', 'POST', [], 400);
    // A guest can shop before login; merging is atomic and safe to retry.
    const guestId = 'guest-integration-test';
    const userId = signup.user.id;
    await request('/cart?cartId=' + guestId, 'POST', {productId: '2', quantity: 2}, 201);
    await request('/cart?cartId=' + userId, 'POST', {productId: '2', quantity: 1}, 201);
    const merged = await request('/cart/merge', 'POST', {guestCartId: guestId, userCartId: userId}, 201);
    assert.equal(merged.items[0].quantity, 3);
    assert.equal((await request('/cart?cartId=' + guestId)).items.length, 0);
    assert.deepEqual(await request('/cart/merge', 'POST', {guestCartId: guestId, userCartId: userId}, 201), merged);
    await request('/cart?cartId=' + guestId, 'POST', {productId: '2', quantity: 99}, 201);
    await request('/cart/merge', 'POST', {guestCartId: guestId, userCartId: userId}, 409);
    assert.equal((await request('/cart?cartId=' + guestId)).items[0].quantity, 99);
    assert.equal((await request('/cart?cartId=' + userId)).items[0].quantity, 3);

    assert.equal((await request('/products')).length, 8);
    assert.equal((await request('/products/1')).name, 'Wireless Headphones');
    assert.ok((await request('/categories')).includes('audio'));
    await request('/categories', 'POST', { name: 'fitness' }, 201);
    assert.ok((await request('/categories')).includes('fitness'));
    const product = await request('/products', 'POST', {
      name: 'Yoga Mat', price: 1200, category: 'fitness', stock: 10,
    }, 201);
    assert.deepEqual(await request('/products?q=yoga&category=fitness'), [product]);
    assert.deepEqual(await request('/products/' + product.id), product);

    assert.equal((await request('/cart')).items.length, 0);
    const cart = await request('/cart', 'POST', { productId: product.id }, 201);
    assert.equal(cart.total, 1400);
    assert.deepEqual(await request('/cart'), cart);
    assert.equal((await request('/cart?cartId=other')).items.length, 0);
    await request('/cart/items/' + product.id, 'PATCH', { quantity: 2 });
    assert.equal((await request('/cart')).total, 2400);
    await request('/cart/items/' + product.id, 'DELETE');
    assert.equal((await request('/cart')).items.length, 0);
    await request('/cart', 'POST', { productId: product.id, quantity: 2 }, 201);

    assert.deepEqual(await request('/orders'), []);
    const order = await request('/orders', 'POST', {
      delivery: { name: 'Ali', phone: '03001234567', address: 'House 12', city: 'Islamabad' },
      paymentMethod: 'COD',
    }, 201);
    assert.equal(order.total, 2400);
    assert.deepEqual(await request('/orders'), [order]);
    assert.deepEqual(await request('/orders?cartId=other'), []);
    assert.equal((await request('/products/' + product.id)).stock, 8);
    assert.equal((await request('/cart')).items.length, 0);
  } finally {
    await cleanup();
  }
});

test('request pipeline validates inputs, traces responses, and preserves state on failure', async () => {
  const { app, cleanup } = await isolatedApp();
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    async function check(path, options, status) {
      const response = await fetch(base + path, options);
      assert.equal(response.status, status, path);
      const malformed = options.body === '{';
      if (!malformed) assert.match(response.headers.get('x-request-id'), /^[\da-f-]{36}$/);
      const body = await response.json();
      if (status >= 400) {
        assert.equal(body.statusCode, status);
        assert.equal(typeof body.message, 'string');
        if (!malformed) assert.equal(body.requestId, response.headers.get('x-request-id'));
        assert.equal(body.path, path.split('?')[0]);
        assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
      }
      return { response, body };
    }
    const json = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const { response } = await check('/products', {}, 200);
    assert.match(response.headers.get('x-response-time'), /^\d+\.\d{2}ms$/);
    await check('/categories', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"name":"blocked"}' }, 415);
    await check('/categories', json([]), 400);
    await check('/categories', json({ name: 123 }), 400);
    await check('/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' }, 400);
    assert.ok(!(await check('/categories', {}, 200)).body.includes('blocked'));
    const category = await check('/categories', json({ name: ' Fitness ' }), 201);
    assert.equal(category.body.name, 'fitness');
    await check('/categories', json({ name: 'fitness' }), 409);
    await check('/products', json({ name: 'Bad', price: '100', stock: 1, category: 'audio' }), 400);
    await check('/products', json({ name: 'Bad', price: 100, stock: 1, category: 'missing' }), 400);
    await check('/products?q=a&q=b', {}, 400);
    await check('/cart?cartId=a&cartId=b', {}, 400);
    await check('/cart?cartId=%20', {}, 400);
    for (const quantity of [null, '2', 0, -1, 1.5, 100]) {
      await check('/cart', json({ productId: '1', quantity }), 400);
    }
    await check('/cart', json({ productId: {} }), 400);
    assert.equal((await check('/cart', {}, 200)).body.items.length, 0);
    const cart = await check('/cart', json({ productId: '1' }), 201);
    assert.equal(cart.body.items[0].quantity, 1);
    await check('/cart/items/1', { ...json({ quantity: 0 }), method: 'PATCH' }, 400);
    await check('/orders', json({ delivery: { name: 'Ali', phone: 123, address: 'House', city: 'Islamabad' }, paymentMethod: 'COD' }), 400);
    await check('/orders', json({ delivery: { name: 'Ali', phone: '0300', address: 'House', city: 'Islamabad', postal: {} }, paymentMethod: 'COD' }), 400);
    assert.equal((await check('/cart', {}, 200)).body.items[0].quantity, 1);
    assert.equal((await check('/products/1', {}, 200)).body.stock, 100);
    await check('/products/missing', {}, 404);
    await check('/missing', {}, 404);
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.ok(page.headers.get('x-request-id'));
  } finally {
    await cleanup();
  }
});
