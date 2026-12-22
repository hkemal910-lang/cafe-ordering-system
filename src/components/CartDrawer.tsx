import { useEffect, useState } from 'react';
import type { Menu, Order, CartState, CartLine } from '../types';
import { ProductImage } from './ProductImage';
import { formatBirr, priceCart } from '../lib/cart';
import { api } from '../lib/api';

type Props = {
  open: boolean;
  onClose: () => void;
  menu: Menu | null;
  cart: CartState;
  onSetQuantity: (productId: string, quantity: number) => void;
  onSetInstructions: (productId: string, text: string) => void;
  onRemove: (productId: string) => void;
  onSetTable: (value: string) => void;
  onSetNote: (value: string) => void;
  onClear: () => void;
  onPlaced: (order: Order) => void;
};

export function CartDrawer({
  open,
  onClose,
  menu,
  cart,
  onSetQuantity,
  onSetInstructions,
  onRemove,
  onSetTable,
  onSetNote,
  onClear,
  onPlaced,
}: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const products = menu?.products || [];
  const { detailed, itemCount, subtotal } = priceCart(cart.lines, products);
  const tableValid = /^[0-9]{1,2}$/.test(cart.tableNumber) && Number(cart.tableNumber) >= 1;
  const canSubmit = itemCount > 0 && tableValid;

  async function placeOrder() {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const items: CartLine[] = cart.lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        specialInstructions: l.specialInstructions,
      }));
      const { order } = await api.placeOrder({
        tableNumber: cart.tableNumber,
        items,
        note: cart.note,
      });
      onClear();
      onPlaced(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className={`scrim ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        className={`cart-panel ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Your order"
        aria-hidden={!open}
      >
        <header className="cart-head">
          <div>
            <p className="eyebrow">Your order</p>
            <h2>{itemCount === 0 ? 'Cart is empty' : `${itemCount} item${itemCount === 1 ? '' : 's'}`}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close cart">
            ✕
          </button>
        </header>

        <div className="cart-body">
          {detailed.length === 0 ? (
            <div className="cart-empty">
              <span className="cart-empty-mark" aria-hidden="true">
                S
              </span>
              <p>Nothing here yet. Add something from the menu and it will show up here.</p>
              <button className="btn btn-dark" onClick={onClose}>
                Browse menu
              </button>
            </div>
          ) : (
            <>
              <ul className="cart-lines">
                {detailed.map((line) => (
                  <li key={line.productId} className="cart-line">
                    <ProductImage
                      className="cart-thumb"
                      src={line.product.image}
                      alt={line.product.name}
                      monogram={line.product.name}
                    />
                    <div className="cart-line-main">
                      <div className="cart-line-top">
                        <div>
                          <p className="cart-line-name">{line.product.name}</p>
                          <p className="cart-line-price">{formatBirr(line.product.price)} each</p>
                        </div>
                        <p className="cart-line-total">{formatBirr(line.lineTotal)}</p>
                      </div>
                      <div className="cart-line-controls">
                        <div
                          className="stepper"
                          role="group"
                          aria-label={`Quantity for ${line.product.name}`}
                        >
                          <button
                            onClick={() => onSetQuantity(line.productId, line.quantity - 1)}
                            aria-label={`Decrease ${line.product.name}`}
                          >
                            −
                          </button>
                          <span aria-live="polite">{line.quantity}</span>
                          <button
                            onClick={() => onSetQuantity(line.productId, line.quantity + 1)}
                            aria-label={`Increase ${line.product.name}`}
                          >
                            +
                          </button>
                        </div>
                        <button
                          className="link-btn"
                          onClick={() => onRemove(line.productId)}
                          aria-label={`Remove ${line.product.name}`}
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        className="note-input"
                        type="text"
                        placeholder="Special instructions (e.g. no sugar)"
                        maxLength={240}
                        value={line.specialInstructions}
                        onChange={(e) => onSetInstructions(line.productId, e.target.value)}
                        aria-label={`Special instructions for ${line.product.name}`}
                      />
                    </div>
                  </li>
                ))}
              </ul>

              <div className="cart-checkout">
                <label className="field">
                  <span className="field-label">Table number</span>
                  <input
                    className="text-input"
                    inputMode="numeric"
                    placeholder="e.g. 7"
                    value={cart.tableNumber}
                    onChange={(e) => onSetTable(e.target.value)}
                    aria-label="Table number"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Order note (optional)</span>
                  <input
                    className="text-input"
                    type="text"
                    placeholder="Allergies, cutlery, timing…"
                    maxLength={240}
                    value={cart.note}
                    onChange={(e) => onSetNote(e.target.value)}
                    aria-label="Order note"
                  />
                </label>
              </div>
            </>
          )}
        </div>

        {detailed.length > 0 && (
          <footer className="cart-foot">
            <div className="cart-total-row">
              <span>Total</span>
              <strong>{formatBirr(subtotal)}</strong>
            </div>
            {!tableValid && <p className="hint">Enter your table number so we know where to serve.</p>}
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <button
              className="btn btn-dark btn-block"
              disabled={!canSubmit || submitting}
              onClick={placeOrder}
            >
              {submitting ? 'Placing order…' : 'Place order'}
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
