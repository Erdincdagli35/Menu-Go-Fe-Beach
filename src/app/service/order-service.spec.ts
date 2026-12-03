import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { describeOrderError, OrderService } from './order-service';

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;
  const api = 'https://menu-go-be-beach-test.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
    sessionStorage.clear();
  });
  afterEach(() => httpMock.verify());

  it('POSTs the order without CSRF and sends only ids and quantities', () => {
    const body = { lang: 'EN', items: [{ productId: 1, quantity: 2 }] };
    service.create(body).subscribe();
    const req = httpMock.expectOne(`${api}/orders`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.has('X-XSRF-TOKEN')).toBeFalse();
    expect(req.request.headers.has('X-Customer-Session')).toBeFalse();
    req.flush({});
  });

  it('creates a customer session from the QR and sends its token in the order header', () => {
    service.resolveLocation('opaque-qr').subscribe(location => expect(location.displayName).toBe('Şemsiye 01'));
    const createSession = httpMock.expectOne(`${api}/public/customer-sessions`);
    expect(createSession.request.method).toBe('POST');
    expect(createSession.request.body).toEqual({ qrToken: 'opaque-qr' });
    createSession.flush({ sessionToken: 'customer-session-secret', location: { id: 4, displayName: 'Şemsiye 01', locationType: 'UMBRELLA' } });

    const body = { lang: 'TR', items: [{ productId: 2, quantity: 1 }] };
    service.create(body).subscribe();
    const order = httpMock.expectOne(`${api}/orders`);
    expect(order.request.method).toBe('POST');
    expect(order.request.body).toEqual(body);
    expect(order.request.body.locationToken).toBeUndefined();
    expect(order.request.headers.get('X-Customer-Session')).toBe('customer-session-secret');
    order.flush({});
  });

  it('resolves a location QR and tracks an order with its separate capability', () => {
    service.resolveLocation('opaque-qr').subscribe();
    const resolve = httpMock.expectOne(`${api}/public/customer-sessions`);
    expect(resolve.request.method).toBe('POST');
    resolve.flush({ sessionToken: 'tracking-session', location: { id: 4, displayName: 'Şemsiye 01', locationType: 'UMBRELLA' } });

    service.trackOrder(15, 'tracking-secret').subscribe();
    const track = httpMock.expectOne(`${api}/orders/public/15/status`);
    expect(track.request.method).toBe('GET');
    expect(track.request.headers.get('X-Order-Tracking-Token')).toBe('tracking-secret');
    track.flush({ id: 15, status: 'NEW', createdAt: '', updatedAt: '' });
  });

  it('lists orders with paging and status filter using the session', () => {
    service.list(2, 10, 'NEW').subscribe();
    const req = httpMock.expectOne(r => r.url === `${api}/orders`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBeTrue();
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');
    expect(req.request.params.get('status')).toBe('NEW');
    req.flush({});
  });

  it('omits status param when no filter', () => {
    service.list().subscribe();
    const req = httpMock.expectOne(r => r.url === `${api}/orders`);
    expect(req.request.params.has('status')).toBeFalse();
    req.flush({});
  });

  it('updates status only after fetching a CSRF token', () => {
    service.updateStatus(7, 'PREPARING').subscribe();
    const csrf = httpMock.expectOne(`${api}/auth/csrf`);
    expect(csrf.request.withCredentials).toBeTrue();
    csrf.flush({ token: 'tok' });
    const put = httpMock.expectOne(`${api}/orders/7/status`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ status: 'PREPARING' });
    expect(put.request.headers.get('X-XSRF-TOKEN')).toBe('tok');
    expect(put.request.withCredentials).toBeTrue();
    put.flush({});
  });

  it('maps error statuses to messages', () => {
    const mk = (status: number, messages?: string[]) =>
      new HttpErrorResponse({ status, error: { status, messages } });
    expect(describeOrderError(mk(400, ['note too long']), 'EN')).toContain('note too long');
    expect(describeOrderError(mk(401), 'EN')).toContain('not authorized');
    expect(describeOrderError(mk(403))).toContain('yetkili değil');
    expect(describeOrderError(mk(404), 'EN')).toContain('not found');
    expect(describeOrderError(mk(409), 'EN')).toContain('not allowed');
    expect(describeOrderError(mk(422, ['Out of stock: Tea']), 'EN')).toContain('Out of stock: Tea');
    expect(describeOrderError(mk(0), 'EN')).toContain('Cannot reach');
    expect(describeOrderError(mk(500), 'EN')).toContain('Something went wrong');
  });
});
