import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';

import { CreateOrderRequest, CustomerSessionResponse, LocationResolution, Order, OrderPage, OrderStatus, TrackedOrder, PreparationQueue, PreparationStation, PreparationTaskStatus, PreparationTask, NotificationInbox } from '../model/order';

export interface CurrentUser {
  authenticated: boolean;
  username: string;
  displayName?: string;
  role: 'ADMIN' | 'MANAGER' | 'WAITER' | 'KITCHEN' | 'BAR';
  locationId?: number;
  locationName?: string;
}

interface CsrfResponse {
  token: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly apiURL = 'https://menu-go-be-beach-test.up.railway.app/api';
  private readonly orderURL = `${this.apiURL}/orders`;
  private readonly authURL = `${this.apiURL}/auth`;

  constructor(private http: HttpClient) {}

  private readonly customerSessionKey = 'teras-otel.customer-session';

  /** Creates an anonymous customer session from the opaque QR token. The raw session token stays in sessionStorage. */
  resolveLocation(qrToken: string): Observable<LocationResolution> {
    this.clearCustomerSession();
    return this.http.post<CustomerSessionResponse>(`${this.apiURL}/public/customer-sessions`, { qrToken }).pipe(
      map(response => {
        try {
          sessionStorage.setItem(this.customerSessionKey, JSON.stringify({ qrToken, sessionToken: response.sessionToken }));
        } catch {
          // If browser storage is unavailable, the order is safely rejected rather than sent without a session.
        }
        return response.location;
      })
    );
  }

  /** Public, CSRF-exempt. The umbrella is derived by the backend from X-Customer-Session. */
  create(request: CreateOrderRequest): Observable<Order> {
    const session = this.readCustomerSession();
    const headers = session ? new HttpHeaders({ 'X-Customer-Session': session.sessionToken }) : undefined;
    return this.http.post<Order>(this.orderURL, request, headers ? { headers } : {});
  }

  clearCustomerSession(): void {
    try { sessionStorage.removeItem(this.customerSessionKey); } catch { /* browser storage may be unavailable */ }
  }

  private readCustomerSession(): { qrToken: string; sessionToken: string } | null {
    try {
      const raw = sessionStorage.getItem(this.customerSessionKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { qrToken?: unknown; sessionToken?: unknown };
      return typeof parsed.qrToken === 'string' && typeof parsed.sessionToken === 'string' && parsed.sessionToken
        ? { qrToken: parsed.qrToken, sessionToken: parsed.sessionToken }
        : null;
    } catch { return null; }
  }

  trackOrder(id: number, token: string): Observable<TrackedOrder> {
    return this.http.get<TrackedOrder>(`${this.orderURL}/public/${id}/status`, {
      headers: new HttpHeaders({ 'X-Order-Tracking-Token': token })
    });
  }

  getCurrentUser(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(`${this.authURL}/me`, { withCredentials: true });
  }

  list(page = 0, size = 20, status?: OrderStatus | null): Observable<OrderPage> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<OrderPage>(this.orderURL, { params, withCredentials: true });
  }

  updateStatus(id: number, status: OrderStatus): Observable<Order> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.put<Order>(
        `${this.orderURL}/${id}/status`, { status }, { headers, withCredentials: true }
      ))
    );
  }

  /** Authenticated server-push stream; payloads are invalidation hints only. */
  openNotificationStream(): EventSource {
    return new EventSource(`${this.apiURL}/admin/notifications/stream`, { withCredentials: true });
  }

  listNotifications(limit = 30): Observable<NotificationInbox> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<NotificationInbox>(`${this.apiURL}/admin/notifications`, { params, withCredentials: true });
  }

  markNotificationRead(id: number): Observable<void> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.post<void>(`${this.apiURL}/admin/notifications/${id}/read`, {}, { headers, withCredentials: true }))
    );
  }

  listPreparation(station: PreparationStation, status?: PreparationTaskStatus | null): Observable<PreparationQueue> {
    let params = new HttpParams().set('station', station);
    if (status) params = params.set('status', status);
    return this.http.get<PreparationQueue>(`${this.orderURL}/preparation`, { params, withCredentials: true });
  }

  updatePreparationStatus(orderId: number, station: PreparationStation, status: PreparationTaskStatus): Observable<PreparationTask> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.put<PreparationTask>(
        `${this.orderURL}/${orderId}/preparation/${station}/status`,
        { status }, { headers, withCredentials: true }
      ))
    );
  }

  private csrfHeaders(): Observable<HttpHeaders> {
    return this.http.get<CsrfResponse>(`${this.authURL}/csrf`, { withCredentials: true }).pipe(
      switchMap(response => [new HttpHeaders({ 'X-XSRF-TOKEN': response.token })])
    );
  }
}

/** Turns an HTTP failure into a user-facing message (TR/EN). */
export function describeOrderError(err: unknown, lang: string = 'TR'): string {
  const en = lang === 'EN';
  const e = err as HttpErrorResponse;
  const detail = Array.isArray(e?.error?.messages) && e.error.messages.length
    ? ' ' + e.error.messages.join(' ') : '';
  switch (e?.status) {
    case 0: return en ? 'Cannot reach the server.' : 'Sunucuya ulaşılamadı.';
    case 400: return (en ? 'Invalid request.' : 'Geçersiz istek.') + detail;
    case 401:
    case 403: return en ? 'Your session is not authorized. Please log in again.'
                        : 'Oturumunuz yetkili değil. Lütfen tekrar giriş yapın.';
    case 404: return en ? 'Order or product not found.' : 'Sipariş veya ürün bulunamadı.';
    case 409: return (en ? 'This status change is not allowed or the order was already changed.'
                         : 'Bu durum değişikliğine izin verilmiyor veya sipariş zaten değişmiş.') + detail;
    case 422: return (en ? 'Some products cannot be ordered (unavailable or out of stock).'
                         : 'Bazı ürünler sipariş edilemiyor (mevcut değil veya stokta yok).') + detail;
    default: return en ? 'Something went wrong. Please try again.' : 'Bir hata oluştu. Lütfen tekrar deneyin.';
  }
}
