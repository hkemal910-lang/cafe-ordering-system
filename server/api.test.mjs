import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from './app.js';

let server;
let baseUrl;
let dataDir;

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sheger-test-'));
  const { app } = createApp({ dataDir, distDir: path.join(dataDir, 'no-dist'), staffPasscode: '2468' });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(() => {
  server?.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function request(pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers || {}) },
  });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { res, body };
}

async function staffLogin() {
  const { res } = await request('/api/staff/login', {
    method: 'POST',
    body: JSON.stringify({ passcode: '2468' }),
  });
  assert.equal(res.status, 200);
  const cookie = res.headers.get('set-cookie');
  assert.ok(cookie && cookie.includes('sheger_staff='), 'login should set session cookie');
  assert.ok(cookie.includes('HttpOnly'), 'session cookie must be HttpOnly');
  return cookie.split(';')[0];
}

test('menu returns categories and ETB-priced products', async () => {
  const { res, body } = await request('/api/menu');
  assert.equal(res.status, 200);
  assert.ok(body.categories.length >= 5, 'expected several categories');
  assert.ok(body.products.length >= 15, 'expected sample products');
  assert.equal(body.cafe.currency, 'ETB');
  const coffee = body.products.find((p) => p.id === 'macchiato');
  assert.deepEqual(Object.keys(coffee).sort(), [
    'categoryId',
    'currency',
    'description',
    'id',
    'image',
    'name',
    'price',
    'tags',
  ]);
  assert.equal(coffee.currency, 'ETB');
  assert.ok(coffee.price > 0);
  assert.ok(body.products.every((p) => p.price > 0 && p.categoryId));
});

test('placing an order computes totals from menu prices, ignoring client prices', async () => {
  const { res, body } = await request('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      tableNumber: '7',
      items: [
        { productId: 'macchiato', quantity: 2, price: 1, specialInstructions: 'No sugar' },
        { productId: 'sheger-burger', quantity: 1, specialInstructions: 'Well done' },
      ],
    }),
  });
  assert.equal(res.status, 201);
  const order = body.order;
  assert.equal(order.tableNumber, 7);
  assert.equal(order.status, 'new');
  assert.equal(order.items.length, 2);
  assert.equal(order.items[0].unitPrice, 85);
  assert.equal(order.items[0].lineTotal, 170);
  assert.equal(order.items[0].specialInstructions, 'No sugar');
  assert.equal(order.items[1].specialInstructions, 'Well done');
  assert.equal(order.total, 170 + 260);
});

test('order validation rejects bad table, empty cart, unknown product and bad quantity', async () => {
  const cases = [
    { tableNumber: '', items: [{ productId: 'macchiato', quantity: 1 }] },
    { tableNumber: '0', items: [{ productId: 'macchiato', quantity: 1 }] },
    { tableNumber: '12', items: [] },
    { tableNumber: '12', items: [{ productId: 'nope', quantity: 1 }] },
    { tableNumber: '12', items: [{ productId: 'macchiato', quantity: 0 }] },
    { tableNumber: '12', items: [{ productId: 'macchiato', quantity: 999 }] },
  ];
  for (const payload of cases) {
    const { res } = await request('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(payload)}`);
  }
});

test('staff orders endpoint is private without a valid session', async () => {
  const { res } = await request('/api/staff/orders');
  assert.equal(res.status, 401);

  const forged = await request('/api/staff/orders', { headers: { cookie: 'sheger_staff=abc.def' } });
  assert.equal(forged.res.status, 401);

  const patch = await request('/api/staff/orders/anything', {
    method: 'PATCH',
    body: JSON.stringify({ status: 'completed' }),
  });
  assert.equal(patch.res.status, 401);
});

test('staff login rejects a wrong passcode', async () => {
  const { res, body } = await request('/api/staff/login', {
    method: 'POST',
    body: JSON.stringify({ passcode: 'wrong' }),
  });
  assert.equal(res.status, 401);
  assert.match(body.error, /passcode/i);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('staff can view incoming orders and advance them through all statuses', async () => {
  const created = await request('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      tableNumber: '14',
      items: [{ productId: 'cappuccino', quantity: 3, specialInstructions: 'Extra hot' }],
    }),
  });
  assert.equal(created.res.status, 201);
  const orderId = created.body.order.id;

  const cookie = await staffLogin();

  const session = await request('/api/staff/session', { headers: { cookie } });
  assert.equal(session.body.authenticated, true);

  const list = await request('/api/staff/orders', { headers: { cookie } });
  assert.equal(list.res.status, 200);
  const listed = list.body.orders.find((o) => o.id === orderId);
  assert.ok(listed, 'new order should appear in staff list');
  assert.equal(listed.tableNumber, 14);
  assert.equal(listed.items[0].quantity, 3);
  assert.equal(listed.total, 105 * 3);

  for (const status of ['accepted', 'preparing', 'ready', 'completed']) {
    const update = await request(`/api/staff/orders/${orderId}`, {
      method: 'PATCH',
      headers: { cookie },
      body: JSON.stringify({ status }),
    });
    assert.equal(update.res.status, 200);
    assert.equal(update.body.order.status, status);
  }

  const tracking = await request(`/api/orders/${orderId}`);
  assert.equal(tracking.res.status, 200);
  assert.equal(tracking.body.order.status, 'completed');
  assert.deepEqual(
    tracking.body.order.statusHistory.map((h) => h.status),
    ['new', 'accepted', 'preparing', 'ready', 'completed'],
  );

  const invalid = await request(`/api/staff/orders/${orderId}`, {
    method: 'PATCH',
    headers: { cookie },
    body: JSON.stringify({ status: 'cancelled' }),
  });
  assert.equal(invalid.res.status, 400);

  const missing = await request('/api/staff/orders/does-not-exist', {
    method: 'PATCH',
    headers: { cookie },
    body: JSON.stringify({ status: 'ready' }),
  });
  assert.equal(missing.res.status, 404);
});

test('logout clears the staff session cookie', async () => {
  const cookie = await staffLogin();
  const { res } = await request('/api/staff/logout', { method: 'POST', headers: { cookie } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie') || '', /Max-Age=0/);
});

test('orders persist to disk across store instances', async () => {
  const file = path.join(dataDir, 'store.json');
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(saved.orders.length >= 2, 'orders should be written to store.json');
  const { createStore } = await import('./store.js');
  const reopened = createStore(dataDir);
  assert.equal(reopened.listOrders().length, saved.orders.length);
});
