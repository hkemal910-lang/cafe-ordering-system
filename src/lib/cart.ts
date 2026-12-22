import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CartLine, Product } from '../types';

const STORAGE_KEY = 'sheger.cart.v1';

export type CartState = {
  tableNumber: string;
  note: string;
  lines: CartLine[];
};

const EMPTY: CartState = { tableNumber: '', note: '', lines: [] };

function load(): CartState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<CartState>;
    return {
      tableNumber: typeof parsed.tableNumber === 'string' ? parsed.tableNumber : '',
      note: typeof parsed.note === 'string' ? parsed.note : '',
      lines: Array.isArray(parsed.lines)
        ? parsed.lines.filter(
            (l): l is CartLine =>
              !!l && typeof l.productId === 'string' && Number.isFinite(l.quantity),
          )
        : [],
    };
  } catch {
    return EMPTY;
  }
}

export function useCart() {
  const [cart, setCart] = useState<CartState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* storage unavailable — cart stays in memory */
    }
  }, [cart]);

  const add = useCallback((productId: string) => {
    setCart((prev) => {
      const existing = prev.lines.find((l) => l.productId === productId);
      if (existing) {
        return {
          ...prev,
          lines: prev.lines.map((l) =>
            l.productId === productId ? { ...l, quantity: Math.min(20, l.quantity + 1) } : l,
          ),
        };
      }
      return {
        ...prev,
        lines: [...prev.lines, { productId, quantity: 1, specialInstructions: '' }],
      };
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setCart((prev) => ({
      ...prev,
      lines:
        quantity <= 0
          ? prev.lines.filter((l) => l.productId !== productId)
          : prev.lines.map((l) =>
              l.productId === productId
                ? { ...l, quantity: Math.min(20, Math.max(1, Math.round(quantity))) }
                : l,
            ),
    }));
  }, []);

  const setInstructions = useCallback((productId: string, text: string) => {
    setCart((prev) => ({
      ...prev,
      lines: prev.lines.map((l) =>
        l.productId === productId ? { ...l, specialInstructions: text.slice(0, 240) } : l,
      ),
    }));
  }, []);

  const remove = useCallback((productId: string) => {
    setCart((prev) => ({ ...prev, lines: prev.lines.filter((l) => l.productId !== productId) }));
  }, []);

  const setTableNumber = useCallback((value: string) => {
    setCart((prev) => ({ ...prev, tableNumber: value.replace(/[^0-9]/g, '').slice(0, 2) }));
  }, []);

  const setNote = useCallback((value: string) => {
    setCart((prev) => ({ ...prev, note: value.slice(0, 240) }));
  }, []);

  const clear = useCallback(() => {
    setCart((prev) => ({ tableNumber: prev.tableNumber, note: '', lines: [] }));
  }, []);

  return { cart, add, setQuantity, setInstructions, remove, setTableNumber, setNote, clear };
}

export function priceCart(lines: CartLine[], products: Product[]) {
  const detailed = lines
    .map((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!product) return null;
      return { ...line, product, lineTotal: product.price * line.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const itemCount = detailed.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = detailed.reduce((sum, l) => sum + l.lineTotal, 0);
  return { detailed, itemCount, subtotal };
}

export function formatBirr(amount: number) {
  return `ETB ${Math.round(amount).toLocaleString('en-US')}`;
}

export function useTimeAgo(iso: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, now - iso);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m ago`;
}

export function useOrderCount(count: number) {
  return useMemo(() => `${count} item${count === 1 ? '' : 's'}`, [count]);
}
