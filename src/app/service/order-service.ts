import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';

import { CreateOrderRequest, LocationResolution, Order, OrderPage, OrderStatus, TrackedOrder } from '../model/order';

interface CsrfResponse {
  token: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly apiURL = 'https://menu-go-be-beach-test.up.railway.app/api';
  private readonly orderURL = `${this.apiURL}/orders`;
  private readonly authURL = `${this.apiURL}/auth`;

  constructor(private http: HttpClient) {}

  /** Public, CSRF-exempt. Only ids and quantities are sent; the server prices the order. */
  create(request: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.orderURL, request);
  }

  resolveLocation(token: string): Observable<LocationResolution> {
    return this.http.get<LocationResolution>(`${this.apiURL}/public/locations/resolve`, { params: { token } });
  }

  trackOrder(id: number, token: string): Observable<TrackedOrder> {
    return this.http.get<TrackedOrder>(`${this.orderURL}/public/${id}/status`, {
      headers: new HttpHeaders({ 'X-Order-Tracking-Token': token })
    });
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
