import type { Menu, Order, OrderStatus, CartLine } from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  if (!res.ok) {
    const message =
      (body as { error?: string } | null)?.error || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

export const api = {
  menu: () => request<Menu>('/api/menu'),

  placeOrder: (payload: { tableNumber: string; items: CartLine[]; note: string }) =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrder: (id: string) => request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}`),

  staffSession: () => request<{ authenticated: boolean }>('/api/staff/session'),

  staffLogin: (passcode: string) =>
    request<{ ok: true }>('/api/staff/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  staffLogout: () => request<{ ok: true }>('/api/staff/logout', { method: 'POST' }),

  staffOrders: () =>
    request<{ orders: Order[]; stats: Record<string, number>; statuses: { id: string; label: string }[] }>(
      '/api/staff/orders',
    ),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<{ order: Order }>(`/api/staff/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
