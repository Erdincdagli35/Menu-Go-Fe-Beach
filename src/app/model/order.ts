export type PreparationStation = 'BAR' | 'KITCHEN';
export type PreparationTaskStatus = 'NEW' | 'PREPARING' | 'READY' | 'CANCELLED';

export interface PreparationTask {
  id: number;
  orderId: number;
  locationName?: string | null;
  station: PreparationStation;
  status: PreparationTaskStatus;
  note?: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface PreparationQueue { content: PreparationTask[]; }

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
/** Backend rejects QR tokens longer than this (LocationService/OrderService). */
export const MAX_LOCATION_TOKEN_LENGTH = 128;

export interface CreateOrderRequest {
  lang?: string;
  note?: string;
  items: { productId: number; quantity: number }[];
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  unitLabel?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  preparationStation?: PreparationStation;
}

export interface Order {
  id: number;
  tableCode?: string | null;
  locationName?: string | null;
  trackingToken?: string | null;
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

export interface LocationResolution { id: number; displayName: string; locationType: string; }
export interface CustomerSessionResponse { sessionToken: string; location: LocationResolution; }
export interface TrackedOrder { id: number; status: OrderStatus; createdAt: string; updatedAt: string; }


export interface OrderNotification {
  id: number;
  eventType: string;
  orderId: number;
  locationId?: number | null;
  preparationStation?: PreparationStation | null;
  status: string;
  summary: string;
  createdAt: string;
  readAt?: string | null;
}

export interface NotificationInbox {
  content: OrderNotification[];
  unreadCount: number;
}
