// Tiny zero-dependency JSON file store. Data lives in DATA_DIR (default ./data).
// Writes are synchronous and atomic so the API can rely on them without locks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const EMPTY = () => ({ secret: crypto.randomBytes(32).toString('hex'), orders: [], counter: 1000 });

export function createStore(dataDir) {
  const dir = path.resolve(dataDir || process.env.DATA_DIR || 'data');
  const file = path.join(dir, 'store.json');
  fs.mkdirSync(dir, { recursive: true });

  let state = load();

  function load() {
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        secret: typeof parsed.secret === 'string' && parsed.secret ? parsed.secret : EMPTY().secret,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        counter: Number.isInteger(parsed.counter) ? parsed.counter : 1000,
      };
    } catch {
      const fresh = EMPTY();
      persist(fresh);
      return fresh;
    }
  }

  function persist(next = state) {
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2));
    fs.renameSync(tmp, file);
  }

  return {
    get secret() {
      return state.secret;
    },
    listOrders() {
      return [...state.orders].sort((a, b) => b.createdAt - a.createdAt);
    },
    getOrder(id) {
      return state.orders.find((o) => o.id === id) || null;
    },
    createOrder(order) {
      state.counter += 1;
      const stored = { ...order, number: state.counter };
      state.orders.push(stored);
      persist();
      return stored;
    },
    updateOrder(id, patch) {
      const index = state.orders.findIndex((o) => o.id === id);
      if (index === -1) return null;
      const next = { ...state.orders[index], ...patch, updatedAt: Date.now() };
      state.orders[index] = next;
      persist();
      return next;
    },
  };
}
