const page = location.pathname.split('/').pop() || 'index.html';
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let session = read('shopease.localSession');
function guestCartId() {
  let id = read('shopease.guestCartId');
  if (!id) { id = `guest-${crypto.randomUUID()}`; save('shopease.guestCartId', id); }
  return id;
}
const cartId = () => session?.user.id || guestCartId();
const checkoutLogin = () => { location.href = 'login.html?next=checkout.html'; };

const draftKey = () => `shopease.checkout.${session?.user.id}`;
const money = value => `Rs. ${Number(value).toLocaleString('en-PK')}`;

function notice(message, error = false) {
  let box = document.querySelector('#api-message');
  if (!box) {
    box = document.createElement('div');
    box.id = 'api-message';
    box.setAttribute('role', 'status');
    document.querySelector('main').prepend(box);
  }
  box.className = `alert alert-${error ? 'danger' : 'success'} m-3`;
  box.textContent = message;
}
async function api(path, method = 'GET', body) {
  const cartPath = path === '/cart' || path.startsWith('/cart/') || path === '/orders';
  const url = cartPath ? `${path}?cartId=${encodeURIComponent(cartId())}` : path;
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Request failed');
  return result;
}

function bindForm(form, callback) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try { await callback(); } catch (error) { notice(error.message, true); }
    finally { button.disabled = false; }
  });
}
function updateBadges(cart) {
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll('a[href="cart.html"]').forEach(link => {
    const badge = link.querySelector('.badge');
    if (badge) badge.textContent = count;
    if (/^(My|View) Cart \(/.test(link.textContent.trim())) link.textContent = `${link.textContent.trim().startsWith('My') ? 'My' : 'View'} Cart (${count})`;
  });
}
const originalMain = document.querySelector('main').innerHTML;
function fillProduct(node, item) {
  const img = node.querySelector('img');
  if (img && item.imageUrl) { img.src = item.imageUrl; img.alt = item.name; }
  else img?.remove();
  node.querySelector('.fw-semibold.small').textContent = item.name;
  const detail = node.querySelector('div.text-secondary');
  if (detail) detail.textContent = `Qty: ${item.quantity}`;
}
function fillTotals(root, cart) {
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  root.querySelectorAll('.d-flex.justify-content-between').forEach(row => {
    const spans = [...row.children].filter(child => child.tagName === 'SPAN');
    if (spans.length !== 2) return;
    const label = spans[0].textContent.trim();
    if (/Subtotal|^\d+ items$/.test(label)) {
      spans[0].textContent = `Subtotal (${count} items)`; spans[1].textContent = money(cart.subtotal);
    } else if (/^(Delivery|Delivery Fee)$/.test(label)) spans[1].textContent = cart.shipping ? money(cart.shipping) : 'Free';
    else if (/^Total/.test(label)) spans[1].textContent = money(cart.total);
  });
  updateBadges(cart);
}
function fillOrderItems(root, cart) {
  const rows = [...root.querySelectorAll('div.d-flex.align-items-center.gap-3.py-2')].filter(row => row.querySelector('img'));
  const template = rows[0];
  if (!template) return;
  for (const item of cart.items) {
    const row = template.cloneNode(true);
    fillProduct(row, item);
    row.querySelector('span.fw-semibold').textContent = money(item.lineTotal);
    template.before(row);
  }
  rows.forEach(row => row.remove());
}
async function cartPage() {
  const cart = await api('/cart');
  const main = document.querySelector('main');
  main.innerHTML = originalMain;
  const tbody = main.querySelector('tbody');
  const template = tbody.querySelector('tr').cloneNode(true);
  tbody.replaceChildren();
  const editing = page === 'edit-cart.html';
  for (const item of cart.items) {
    const row = template.cloneNode(true);
    fillProduct(row, item);
    const cells = row.querySelectorAll('td');
    cells[1].textContent = money(item.price);
    cells[3].textContent = money(item.lineTotal);
    if (editing) {
      const input = row.querySelector('input');
      input.value = item.quantity; input.max = '99'; input.dataset.productId = item.productId;
      input.setAttribute('aria-label', `Quantity for ${item.name}`);
    } else {
      row.querySelector('.qty span').textContent = item.quantity;
      row.querySelectorAll('.qty a').forEach((link, index) => link.addEventListener('click', async event => {
        event.preventDefault();
        try { await api(`/cart/items/${item.productId}`, 'PATCH', { quantity: item.quantity + (index ? 1 : -1) }); await cartPage(); }
        catch(error) { notice(error.message, true); }
      }));
    }
    row.querySelector('a.text-danger').addEventListener('click', async event => {
      event.preventDefault();
      try { await api(`/cart/items/${item.productId}`, 'DELETE'); await cartPage(); } catch(error) { notice(error.message, true); }
    });
    tbody.append(row);
  }
  if (!cart.items.length) tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-secondary">Your cart is empty. Continue shopping to add products.</td></tr>';
  const count = main.querySelector('h4 span');
  if (count) count.textContent = `(${cart.items.reduce((sum,item) => sum + item.quantity,0)} items)`;
  fillTotals(main, cart);
  if (editing) bindForm(main.querySelector('form'), async () => {
    for (const input of main.querySelectorAll('input[data-product-id]')) {
      await api(`/cart/items/${input.dataset.productId}`, 'PATCH', {quantity: Number(input.value)});
    }
    location.href = 'cart.html';
  });
}
async function checkoutPage() {
  const cart = await api('/cart');
  if (!cart.items.length) { location.href = 'cart.html'; return; }
  const main = document.querySelector('main');
  const form = main.querySelector('form');
  const draft = read(draftKey()) || { delivery: {name: session.user.name, phone: session.user.phone} };
  const fields = {name:'fn',phone:'ph',address:'ad',city:'ct',postal:'pc'};
  for (const [key,id] of Object.entries(fields)) {
    const input = document.getElementById(id);
    input.value = draft.delivery?.[key] || (key === 'city' ? 'Islamabad' : '');
  }
  const online = form.querySelector('[value="Online"]');
  online.disabled = true;
  online.closest('label').title = 'Online payments are not available yet';
  form.querySelector('[value="COD"]').checked = true;
  function persist() {
    const delivery = Object.fromEntries(Object.entries(fields).map(([key,id]) => [key,document.getElementById(id).value]));
    if (!delivery.postal.trim()) delete delivery.postal;
    save(draftKey(), {delivery,paymentMethod:'COD'});
  }
  form.addEventListener('input', persist);
  form.addEventListener('change', persist);
  bindForm(form, async () => { persist(); location.href = 'review-order.html'; });
  fillOrderItems(main, cart);
  fillTotals(main, cart);
  const header = main.querySelector('.col-lg-5 .px-4');
  if (header) header.textContent = `Your Order (${cart.items.length} items)`;
}
async function reviewPage() {
  const draft = read(draftKey());
  if (!draft) { location.href = 'checkout.html'; return; }
  const cart = await api('/cart');
  if (!cart.items.length) { location.href = 'cart.html'; return; }
  const main = document.querySelector('main');
  const values = main.querySelectorAll('.row.g-2.small .col-8');
  ['name','phone','address','city'].forEach((key,index) => values[index].textContent = draft.delivery[key]);
  values[4].textContent = '2–4 Days';
  fillOrderItems(main, cart);
  fillTotals(main, cart);
  const itemsHeading = main.querySelector('.fw-bold.border-bottom span');
  if (itemsHeading) itemsHeading.textContent = `Items to be Delivered (${cart.items.length})`;
  const label = main.querySelector('label[for="orderDone"]');
  const button = document.createElement('button');
  button.className = label.className; button.innerHTML = label.innerHTML;
  label.replaceWith(button);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const order = await api('/orders', 'POST', draft);
      localStorage.removeItem(draftKey());
      updateBadges({items:[]});
      const modal = document.querySelector('#orderModal');
      const thanks = modal.querySelector('p');
      thanks.textContent = `Thank you, ${order.delivery.name}! Your order #${order.id} has been confirmed.`;
      const lines = modal.querySelectorAll('.d-flex.justify-content-between');
      lines[0].lastElementChild.textContent = money(order.total);
      lines[2].lastElementChild.textContent = `${order.delivery.address}, ${order.delivery.city}`;
      document.querySelector('#orderDone').checked = true;
    } catch(error) { button.disabled = false; notice(error.message, true); }
  });
}

let snackbarTimeout;

function showCartSnackbar(message) {
  const snackbar = document.querySelector('#cart-snackbar');
  snackbar.textContent = message;
  clearTimeout(snackbarTimeout);
  snackbarTimeout = setTimeout(() => {
    snackbar.textContent = '';
  }, 3500);
}

function bindAddButton(original, product, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = original.className;
  button.textContent = product.stock ? label : 'Sold out';
  button.disabled = !product.stock;
  original.replaceWith(button);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const cart = await api('/cart', 'POST', { productId: product.id, quantity: 1 });
      updateBadges(cart);
      showCartSnackbar(product.name + ' added to cart.');
    } catch (error) {
      notice(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

async function init() {
  if (['login.html', 'signup.html'].includes(page)) {
    const next = new URLSearchParams(location.search).get('next');
    if (next === 'checkout.html') {
      notice('Log in or create an account to continue checkout. Your cart is saved.');
      document.querySelectorAll('a[href="login.html"], a[href="signup.html"]').forEach(link => {
        link.href += '?next=checkout.html';
      });
    }
    const form = document.querySelector('form');
    bindForm(form, async () => {
      const identifier = document.querySelector('#em').value.trim().toLowerCase();
      const password = document.querySelector('#pw').value;
      let result;
      if (page === 'signup.html') {
        if (password !== document.querySelector('#cp').value) throw new Error('Passwords do not match');
        result = await api('/auth/signup', 'POST', {
          name: document.querySelector('#fn').value.trim(),
          phone: document.querySelector('#ph').value.trim(), email: identifier, password,
        });
      } else {
        result = await api('/auth/login', 'POST', { identifier, password });
      }
      // Merge before switching identities, so a failed merge leaves the guest cart available.
      const guestId = read('shopease.guestCartId');
      if (guestId) await api('/cart/merge', 'POST', { guestCartId: guestId, userCartId: result.user.id });
      save('shopease.localSession', result);
      localStorage.removeItem('shopease.guestCartId');
      const next = new URLSearchParams(location.search).get('next');
      location.href = next === 'checkout.html' ? 'checkout.html' : 'index.html';
    });
    return;
  }
  const protectedPages = ['checkout.html', 'review-order.html'];
  if (!session && protectedPages.includes(page)) { checkoutLogin(); return; }
  if (session) {
    document.querySelectorAll('nav a[href="login.html"]').forEach(link => {
      link.textContent = `Logout (${session.user.name})`;
      link.addEventListener('click', async event => {
        event.preventDefault();
        localStorage.removeItem('shopease.localSession');
        location.href = 'index.html';
      });
    });
  }
  if (page === 'cart.html' || page === 'edit-cart.html') return cartPage();
  if (page === 'checkout.html') return checkoutPage();
  if (page === 'review-order.html') return reviewPage();
  const products = await api('/products');
  const cards = [...document.querySelectorAll('.pcard')];
  const column = cards.at(-1).parentElement;
  products.slice(cards.length).forEach(product => {
    const copy = column.cloneNode(true);
    copy.querySelector('.pcard-img-wrap').hidden = true;
    copy.querySelector('.stars').remove();
    copy.querySelector('.p-3 > .text-secondary').textContent = product.category;
    column.parentElement.append(copy);
    cards.push(copy.querySelector('.pcard'));
  });
  cards.forEach((card, index) => {
    const product = products[index];
    if (!product) return;
    card.querySelector('.fw-bold.small.text-dark').textContent = product.name;
    card.querySelector('.pt-2 .fw-bold').textContent = money(product.price);
    bindAddButton(card.querySelector('.btn-p'), product, 'Add');
  });
  const featured = products.find(product => product.id === '1');
  if (featured) {
    bindAddButton(document.querySelector('#featured-deal label[for="c1"]'), featured, 'Claim Deal & Add to Cart');
  }
  const search = document.querySelector('input[placeholder="Search gear, gadgets…"]');
  search?.addEventListener('input', () => {
    document.querySelectorAll('.pcard').forEach((card, index) => { card.parentElement.hidden = !products[index]?.name.toLowerCase().includes(search.value.toLowerCase()); });
  });
  updateBadges(await api('/cart'));
}
init().catch(error => {
  if (!session && ['checkout.html', 'review-order.html'].includes(page)) checkoutLogin();
  else notice(`${error.message}. Please try again.`, true);
});
