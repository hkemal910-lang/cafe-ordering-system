import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Order, OrderStatus } from '../types';
import { api, ApiError } from '../lib/api';
import { formatBirr } from '../lib/cart';

const STATUS_META: { id: OrderStatus; label: string; next?: OrderStatus; action?: string }[] = [
  { id: 'new', label: 'New', next: 'accepted', action: 'Accept order' },
  { id: 'accepted', label: 'Accepted', next: 'preparing', action: 'Start preparing' },
  { id: 'preparing', label: 'Preparing', next: 'ready', action: 'Mark ready' },
  { id: 'ready', label: 'Ready', next: 'completed', action: 'Complete order' },
  { id: 'completed', label: 'Completed' },
];

const STATUS_IDS = STATUS_META.map((s) => s.id);

function elapsed(ts: number, now: number) {
  const mins = Math.max(0, Math.floor((now - ts) / 60000));
  if (mins < 1) return 'just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
}

type Props = { onHome: () => void };

export function StaffPage({ onHome }: Props) {
  const [auth, setAuth] = useState<'loading' | 'in' | 'out'>('loading');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [tab, setTab] = useState<'active' | 'completed' | 'all'>('active');
  const [now, setNow] = useState(() => Date.now());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const data = await api.staffOrders();
      setOrders(data.orders);
      setStats(data.stats);
      setLoadError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuth('out');
        setOrders([]);
      } else {
        setLoadError(err instanceof Error ? err.message : 'Could not load orders');
      }
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .staffSession()
      .then(({ authenticated }) => {
        if (!alive) return;
        setAuth(authenticated ? 'in' : 'out');
        if (authenticated) loadOrders();
      })
      .catch(() => alive && setAuth('out'));
    return () => {
      alive = false;
    };
  }, [loadOrders]);

  useEffect(() => {
    if (auth !== 'in') return;
    const poll = window.setInterval(loadOrders, 4000);
    const clock = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(clock);
    };
  }, [auth, loadOrders]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.staffLogin(passcode.trim());
      setPasscode('');
      setAuth('in');
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api.staffLogout();
    } finally {
      setAuth('out');
      setOrders([]);
      setStats({});
    }
  }

  async function setStatus(order: Order, status: OrderStatus) {
    if (updatingId) return;
    setUpdatingId(order.id);
    try {
      const { order: updated } = await api.updateOrderStatus(order.id, status);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setLoadError(null);
      // refresh stats quickly
      loadOrders();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not update order');
    } finally {
      setUpdatingId(null);
    }
  }

  const visible = useMemo(() => {
    if (tab === 'all') return orders;
    if (tab === 'completed') return orders.filter((o) => o.status === 'completed');
    return orders.filter((o) => o.status !== 'completed');
  }, [orders, tab]);

  const activeCount = stats.new + stats.accepted + stats.preparing + stats.ready || 0;

  if (auth === 'loading') {
    return (
      <div className="staff-shell">
        <div className="staff-login">
          <p className="eyebrow">Staff</p>
          <h1>Checking session…</h1>
        </div>
      </div>
    );
  }

  if (auth === 'out') {
    return (
      <div className="staff-shell">
        <header className="staff-top">
          <div className="brand brand-static">
            <span className="brand-mark brand-mark-light">S</span>
            <span className="brand-text brand-text-light">
              <strong>Sheger Café</strong>
              <small>Staff portal</small>
            </span>
          </div>
          <button className="nav-link nav-link-light" onClick={onHome}>
            ← Customer menu
          </button>
        </header>

        <main className="staff-login">
          <p className="eyebrow eyebrow-light">Staff access</p>
          <h1>Sign in to the order board.</h1>
          <p className="staff-login-sub">
            This area is for café staff. Enter the staff passcode to see incoming table orders.
          </p>
          <form onSubmit={login} className="staff-form">
            <label className="field">
              <span className="field-label field-label-light">Staff passcode</span>
              <input
                className="text-input text-input-dark"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                placeholder="Enter passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                aria-label="Staff passcode"
              />
            </label>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <button className="btn btn-light btn-block" disabled={busy || passcode.trim().length === 0}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="staff-hint">Demo passcode for this sample café: 2468</p>
        </main>
      </div>
    );
  }

  return (
    <div className="staff-shell staff-shell-light">
      <header className="staff-top staff-top-light">
        <div className="brand brand-static">
          <span className="brand-mark">S</span>
          <span className="brand-text">
            <strong>Order board</strong>
            <small>Sheger Café · live</small>
          </span>
        </div>
        <nav className="staff-nav">
          <button className="nav-link" onClick={onHome}>
            Customer menu
          </button>
          <button className="btn btn-dark btn-small" onClick={logout}>
            Sign out
          </button>
        </nav>
      </header>

      <main className="staff-main">
        <div className="staff-stats">
          <div className="stat stat-primary">
            <span>Active orders</span>
            <strong>{activeCount}</strong>
          </div>
          {STATUS_META.map((s) => (
            <div key={s.id} className="stat">
              <span>{s.label}</span>
              <strong>{stats[s.id] || 0}</strong>
            </div>
          ))}
        </div>

        <div className="staff-tabs" role="tablist" aria-label="Filter orders">
          {(['active', 'completed', 'all'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={`chip ${tab === t ? 'is-active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'active' ? 'Active' : t === 'completed' ? 'Completed' : 'All orders'}
            </button>
          ))}
        </div>

        {loadError && (
          <p className="error-text error-banner" role="alert">
            {loadError}
          </p>
        )}

        {visible.length === 0 ? (
          <div className="staff-empty">
            <p>
              {tab === 'completed'
                ? 'No completed orders yet.'
                : 'No orders right now. New table orders will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="order-grid">
            {visible.map((order) => {
              const meta = STATUS_META.find((s) => s.id === order.status)!;
              return (
                <article key={order.id} className={`order-card is-${order.status}`}>
                  <header className="order-card-head">
                    <div>
                      <p className="order-table">Table {order.tableNumber}</p>
                      <p className="order-meta">
                        #{order.number} · {elapsed(order.createdAt, now)}
                      </p>
                    </div>
                    <span className={`status-pill status-${order.status}`}>{meta.label}</span>
                  </header>

                  <ul className="order-lines">
                    {order.items.map((item, idx) => (
                      <li key={`${item.productId}-${idx}`} className="order-line">
                        <span className="order-qty">{item.quantity}×</span>
                        <div className="order-line-main">
                          <p>{item.name}</p>
                          {item.specialInstructions && (
                            <p className="order-line-note">“{item.specialInstructions}”</p>
                          )}
                        </div>
                        <span className="order-line-total">{formatBirr(item.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>

                  {order.note && <p className="order-card-note">Note: {order.note}</p>}

                  <footer className="order-card-foot">
                    <div className="order-total">
                      <span>{order.itemCount} items</span>
                      <strong>{formatBirr(order.total)}</strong>
                    </div>
                    <div className="order-actions">
                      {meta.next && (
                        <button
                          className="btn btn-dark btn-small"
                          disabled={updatingId === order.id}
                          onClick={() => setStatus(order, meta.next!)}
                        >
                          {updatingId === order.id ? 'Saving…' : meta.action}
                        </button>
                      )}
                      <label className="status-select">
                        <span className="sr-only">Set status for order #{order.number}</span>
                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) => setStatus(order, e.target.value as OrderStatus)}
                          aria-label={`Order #${order.number} status`}
                        >
                          {STATUS_IDS.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_META.find((m) => m.id === s)!.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
