import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CAFE_INFO, CATEGORIES, PRODUCTS, ORDER_STATUSES, STATUS_LABELS, findProduct } from './menu.js';
import { createStore } from './store.js';

const COOKIE = 'sheger_staff';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_QTY = 20;
const MAX_LINE_ITEMS = 40;
const NOTES_MAX = 240;

function b64url(input) {
  return Buffer.from(input).toString('base64url');
}

function sign(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function publicOrder(order) {
  return {
    id: order.id,
    number: order.number,
    tableNumber: order.tableNumber,
    status: order.status,
    statusLabel: STATUS_LABELS[order.status] || order.status,
    items: order.items,
    itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: order.subtotal,
    serviceFee: order.serviceFee,
    total: order.total,
    note: order.note || '',
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    statusHistory: order.statusHistory.map((h) => ({
      status: h.status,
      label: STATUS_LABELS[h.status] || h.status,
      at: h.at,
    })),
  };
}

export function createApp({ dataDir, distDir, staffPasscode } = {}) {
  const store = createStore(dataDir);
  const passcode = staffPasscode || process.env.STAFF_PASSCODE || '2468';
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  // --- staff session helpers -------------------------------------------------
  const attempts = new Map(); // ip -> { count, resetAt }

  function issueToken() {
    const payload = b64url(JSON.stringify({ role: 'staff', iat: Date.now(), exp: Date.now() + SESSION_TTL_MS }));
    return `${payload}.${sign(payload, store.secret)}`;
  }

  function isStaff(req) {
    const token = parseCookies(req.headers.cookie)[COOKIE];
    if (!token) return false;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return false;
    const expected = sign(payload, store.secret);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    try {
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return claims.role === 'staff' && typeof claims.exp === 'number' && claims.exp > Date.now();
    } catch {
      return false;
    }
  }

  function requireStaff(req, res, next) {
    if (!isStaff(req)) return res.status(401).json({ error: 'Staff authentication required' });
    return next();
  }

  function setSessionCookie(res, req, token, maxAgeSeconds) {
    const secure = req.headers['x-forwarded-proto'] === 'https' || req.protocol === 'https';
    const parts = [
      `${COOKIE}=${encodeURIComponent(token)}`,
      'HttpOnly',
      'Path=/',
      'SameSite=Lax',
      `Max-Age=${maxAgeSeconds}`,
    ];
    if (secure) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  // --- public API ------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sheger-cafe', time: Date.now() });
  });

  app.get('/api/menu', (_req, res) => {
    res.json({
      cafe: CAFE_INFO,
      categories: CATEGORIES,
      products: PRODUCTS.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        currency: CAFE_INFO.currency,
        categoryId: p.categoryId,
        image: p.image,
        tags: p.tags || [],
      })),
      statuses: ORDER_STATUSES.map((s) => ({ id: s, label: STATUS_LABELS[s] })),
    });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body || {};
    const tableRaw = String(body.tableNumber ?? '').trim();
    if (!/^[0-9]{1,2}$/.test(tableRaw) || Number(tableRaw) < 1) {
      return res.status(400).json({ error: 'Please provide a valid table number (1–99).' });
    }
    const tableNumber = Number(tableRaw);

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }
    if (body.items.length > MAX_LINE_ITEMS) {
      return res.status(400).json({ error: 'Too many items in one order.' });
    }

    const items = [];
    for (const raw of body.items) {
      const product = findProduct(String(raw?.productId || ''));
      if (!product) {
        return res.status(400).json({ error: `Unknown menu item: ${String(raw?.productId || '')}` });
      }
      const quantity = Number(raw?.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
        return res.status(400).json({ error: `Invalid quantity for ${product.name}.` });
      }
      const notes = String(raw?.specialInstructions ?? raw?.notes ?? '').trim().slice(0, NOTES_MAX);
      items.push({
        productId: product.id,
        name: product.name,
        categoryId: product.categoryId,
        unitPrice: product.price,
        quantity,
        specialInstructions: notes,
        lineTotal: product.price * quantity,
      });
    }

    const note = String(body.note ?? '').trim().slice(0, NOTES_MAX);
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const now = Date.now();
    const stored = store.createOrder({
      id: crypto.randomBytes(8).toString('hex'),
      tableNumber,
      status: 'new',
      items,
      subtotal,
      serviceFee: 0,
      total: subtotal,
      note,
      createdAt: now,
      updatedAt: now,
      statusHistory: [{ status: 'new', at: now }],
    });

    return res.status(201).json({ order: publicOrder(stored) });
  });

  app.get('/api/orders/:id', (req, res) => {
    const order = store.getOrder(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order: publicOrder(order) });
  });

  // --- staff API -------------------------------------------------------------
  app.post('/api/staff/login', (req, res) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const entry = attempts.get(key);
    if (entry && entry.resetAt > now && entry.count >= 8) {
      return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
    }

    const supplied = String(req.body?.passcode ?? '');
    const expected = passcode;
    const suppliedBuf = Buffer.from(supplied);
    const expectedBuf = Buffer.from(expected);
    const matches =
      suppliedBuf.length === expectedBuf.length && crypto.timingSafeEqual(suppliedBuf, expectedBuf);

    if (!matches) {
      attempts.set(key, {
        count: entry && entry.resetAt > now ? entry.count + 1 : 1,
        resetAt: entry && entry.resetAt > now ? entry.resetAt : now + 5 * 60 * 1000,
      });
      return res.status(401).json({ error: 'Incorrect passcode.' });
    }

    attempts.delete(key);
    setSessionCookie(res, req, issueToken(), SESSION_TTL_MS / 1000);
    return res.json({ ok: true });
  });

  app.post('/api/staff/logout', (req, res) => {
    setSessionCookie(res, req, '', 0);
    res.json({ ok: true });
  });

  app.get('/api/staff/session', (req, res) => {
    res.json({ authenticated: isStaff(req) });
  });

  app.get('/api/staff/orders', requireStaff, (_req, res) => {
    const orders = store.listOrders().map(publicOrder);
    const stats = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    for (const o of orders) stats[o.status] = (stats[o.status] || 0) + 1;
    res.json({ orders, stats, statuses: ORDER_STATUSES.map((s) => ({ id: s, label: STATUS_LABELS[s] })) });
  });

  app.patch('/api/staff/orders/:id', requireStaff, (req, res) => {
    const status = String(req.body?.status || '');
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
    }
    const existing = store.getOrder(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    const now = Date.now();
    const updated = store.updateOrder(existing.id, {
      status,
      statusHistory: [...existing.statusHistory, { status, at: now }],
    });
    return res.json({ order: publicOrder(updated) });
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // --- built client ----------------------------------------------------------
  const clientDir = distDir || path.resolve(process.cwd(), 'dist');
  const indexFile = path.join(clientDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    app.use(express.static(clientDir, { index: false, maxAge: '1h' }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(indexFile);
    });
  } else {
    app.get('/', (_req, res) => {
      res
        .status(200)
        .type('text/plain')
        .send('Sheger Café API is running. Build the client with "npm run build" to serve the app.');
    });
  }

  return { app, store };
}
