const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('assets/js/app.js', 'utf8').split('init().catch')[0];
function browser(path) {
  const storage = new Map();
  const context = vm.createContext({
    location: {pathname: '/' + path, search: '', href: ''},
    localStorage: {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)},
    crypto: {randomUUID: () => 'test-guest'},
    document: {querySelector: () => ({innerHTML: ''})},
    URLSearchParams,
  });
  vm.runInContext(source, context);
  return context;
}
test('guest identity persists and checkout requires login', async () => {
  const context = browser('checkout.html');
  assert.equal(vm.runInContext('cartId()', context), 'guest-test-guest');
  assert.equal(vm.runInContext('cartId()', context), 'guest-test-guest');
  await vm.runInContext('init()', context);
  assert.equal(context.location.href, 'login.html?next=checkout.html');
});
test('guest cart pages load without a login redirect', async () => {
  for (const page of ['cart.html', 'edit-cart.html']) {
    const context = browser(page);
    vm.runInContext('cartPage = async () => { globalThis.loadedCart = true; };', context);
    await vm.runInContext('init()', context);
    assert.equal(context.loadedCart, true);
    assert.equal(context.location.href, '');
  }
});
test('guest add button sends an add request without redirecting', async () => {
  const context = browser('index.html');
  vm.runInContext(`
    globalThis.button = { addEventListener: (name, handler) => { globalThis.click = handler; } };
    document.createElement = () => button;
    api = async (path, method, body) => { globalThis.added = {path, method, body}; return {items: []}; };
    updateBadges = () => {};
    showCartSnackbar = () => {};
    bindAddButton({className: '', replaceWith: () => {}}, {id: '1', name: 'Headphones', stock: 100}, 'Add');
  `, context);
  await context.click();
  assert.equal(context.added.path, '/cart');
  assert.equal(context.added.body.productId, '1');
  assert.equal(context.location.href, '');
});
