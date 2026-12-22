import { useEffect, useState } from 'react';
import type { Order, OrderStatus } from '../types';
import { api } from '../lib/api';
import { formatBirr } from '../lib/cart';
import { SiteHeader } from '../components/SiteHeader';

const STEPS: { id: OrderStatus; label: string; note: string }[] = [
  { id: 'new', label: 'New', note: 'Order received' },
  { id: 'accepted', label: 'Accepted', note: 'Barista confirmed' },
  { id: 'preparing', label: 'Preparing', note: 'In the kitchen' },
  { id: 'ready', label: 'Ready', note: 'On its way to you' },
  { id: 'completed', label: 'Completed', note: 'Served — enjoy' },
];

type Props = {
  orderId: string;
  itemCount: number;
  onHome: () => void;
  onOpenCart: () => void;
  onStaff: () => void;
  cafeName: string;
};

export function TrackPage({ orderId, itemCount, onHome, onOpenCart, onStaff, cafeName }: Props) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { order: fresh } = await api.getOrder(orderId);
        if (!cancelled) {
          setOrder(fresh);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Order not found');
      }
    }

    load();
    const id = window.setInterval(load, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [orderId]);

  const currentIndex = order ? STEPS.findIndex((s) => s.id === order.status) : -1;

  return (
    <div className="page page-track">
      <SiteHeader
        cafeName={cafeName}
        itemCount={itemCount}
        onOpenCart={onOpenCart}
        onHome={onHome}
        onStaff={onStaff}
        showCart={false}
        active="track"
      />

      <main className="track-wrap">
        {error && !order && (
          <div className="track-card">
            <p className="eyebrow">Order</p>
            <h1>We couldn't find that order.</h1>
            <p className="track-sub">{error}</p>
            <button className="btn btn-dark" onClick={onHome}>
              Back to the menu
            </button>
          </div>
        )}

        {!error && !order && (
          <div className="track-card">
            <p className="eyebrow">Order</p>
            <h1>Loading your order…</h1>
          </div>
        )}

        {order && (
          <>
            <div className="track-card track-hero">
              <p className="eyebrow">Order #{order.number} · Table {order.tableNumber}</p>
              <h1>{order.status === 'completed' ? 'Served. Enjoy!' : order.statusLabel + '…'}</h1>
              <p className="track-sub">
                {currentIndex >= 0 ? STEPS[currentIndex].note : order.statusLabel}. We update this page
                automatically while your order moves through the café.
              </p>
              <div className="track-progress" role="list" aria-label="Order progress">
                {STEPS.map((step, index) => (
                  <div
                    key={step.id}
                    role="listitem"
                    className={`track-step ${
                      index < currentIndex ? 'is-done' : index === currentIndex ? 'is-current' : ''
                    }`}
                  >
                    <span className="track-dot">{index < currentIndex ? '✓' : index + 1}</span>
                    <span className="track-step-label">{step.label}</span>
                    <span className="track-step-time">
                      {order.statusHistory.find((h) => h.status === step.id)
                        ? new Date(
                            order.statusHistory.find((h) => h.status === step.id)!.at,
                          ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="track-card">
              <h2 className="track-h2">Your order</h2>
              <ul className="order-items">
                {order.items.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="order-item">
                    <span className="order-qty">{item.quantity}×</span>
                    <div className="order-item-main">
                      <p className="order-item-name">{item.name}</p>
                      {item.specialInstructions && (
                        <p className="order-item-note">“{item.specialInstructions}”</p>
                      )}
                    </div>
                    <span className="order-item-total">{formatBirr(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              {order.note && <p className="order-note">Note: {order.note}</p>}
              <div className="cart-total-row track-total">
                <span>Total · {order.itemCount} items</span>
                <strong>{formatBirr(order.total)}</strong>
              </div>
              <p className="track-footnote">
                Order #{order.number} · Table {order.tableNumber} · Placed{' '}
                {new Date(order.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <div className="track-actions">
                <button className="btn btn-dark" onClick={onHome}>
                  Order more
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
