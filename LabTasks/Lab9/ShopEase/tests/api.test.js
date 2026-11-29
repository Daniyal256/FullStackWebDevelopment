const test = require('node:test');
const assert = require('node:assert/strict');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/app.module.js');

test('ShopEase serves its pages and supports the lab REST API', async () => {
  const app = await NestFactory.create(AppModule, { logger: false });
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
    assert.match(await script.text(), /fetch\(url/);
    assert.equal((await fetch(base + '/data/store.json')).status, 404);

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
    await app.close();
  }
});

test('request pipeline validates inputs, traces responses, and preserves state on failure', async () => {
  const app = await NestFactory.create(AppModule, { logger: false });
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
    await app.close();
  }
});
