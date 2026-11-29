export type OrderStatus = 'NEW' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED';

export const ORDER_STATUSES: OrderStatus[] = ['NEW', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'];

/** Allowed transitions, mirrors backend docs/ORDER_API.md. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: []
};

export const MAX_LINES = 50;
export const MAX_QUANTITY = 20;
export const MAX_NOTE_LENGTH = 500;
export const TABLE_CODE_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

export interface CreateOrderRequest {
  tableCode: string;
  lang?: string;
  note?: string;
  items: { productId: number; quantity: number }[];
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  tableCode: string;
  status: OrderStatus;
  note: string | null;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface OrderPage {
  content: Order[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  status: number;
  error?: string;
  messages?: string[];
}
