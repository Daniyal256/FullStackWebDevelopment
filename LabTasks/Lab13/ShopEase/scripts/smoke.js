const assert = require('node:assert/strict');

async function check(path) {
  const url = new URL(path, process.argv[2] || 'http://127.0.0.1:3000');
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, url.href);
  return response;
}

async function main() {
  assert.match(await (await check('/')).text(), /assets\/js\/app\.js/);
  for (const file of ['app.js', 'app.css']) {
    assert.ok((await (await check('/assets/js/' + file)).text()).length > 0, file);
  }
  const products = await (await check('/products')).json();
  assert.ok(Array.isArray(products) && products.length > 0 && products[0].name);
  console.log('Storefront and assets OK. Products returned:', products.length);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
