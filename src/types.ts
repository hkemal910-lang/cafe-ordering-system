export type Category = { id: string; name: string; blurb: string };

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  categoryId: string;
  image: string;
  tags: string[];
};

export type Cafe = { name: string; tagline: string; currency: string; address: string };

export type Menu = {
  cafe: Cafe;
  categories: Category[];
  products: Product[];
  statuses: { id: string; label: string }[];
};

export type OrderStatus = 'new' | 'accepted' | 'preparing' | 'ready' | 'completed';

export type OrderItem = {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  specialInstructions: string;
  lineTotal: number;
};

export type Order = {
  id: string;
  number: number;
  tableNumber: number;
  status: OrderStatus;
  statusLabel: string;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  serviceFee: number;
  total: number;
  note: string;
  createdAt: number;
  updatedAt: number;
  statusHistory: { status: OrderStatus; label: string; at: number }[];
};

export type CartLine = { productId: string; quantity: number; specialInstructions: string };

export type CartState = {
  tableNumber: string;
  note: string;
  lines: CartLine[];
};
