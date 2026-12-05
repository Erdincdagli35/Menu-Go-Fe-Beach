import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminOrdersComponent } from './admin-orders.component';
import { OrderService } from '../service/order-service';
import { Order, OrderPage } from '../model/order';

describe('AdminOrdersComponent', () => {
  let fixture: ComponentFixture<AdminOrdersComponent>;
  let component: AdminOrdersComponent;
  let service: jasmine.SpyObj<OrderService>;

  const order = (id: number, status: Order['status']): Order => ({
    id, tableCode: 'T-1', status, note: 'extra ice', totalAmount: 70,
    createdAt: '2026-11-29T10:00:00Z', updatedAt: '2026-11-29T10:00:00Z',
    items: [{ id: 1, productId: 1, productName: 'Coffee', unitPrice: 35, quantity: 2, lineTotal: 70 }]
  });
  const page = (content: Order[], totalPages = 1): OrderPage =>
    ({ content, page: 0, size: 20, totalElements: content.length, totalPages });

  function setup(listResult = of(page([order(1, 'NEW'), order(2, 'DELIVERED')]))) {
    service = jasmine.createSpyObj<OrderService>('OrderService', ['getCurrentUser', 'list', 'listPreparation', 'updateStatus', 'listNotifications', 'markNotificationRead', 'openNotificationStream']);
    service.getCurrentUser.and.returnValue(of({ authenticated: true, username: 'admin', role: 'ADMIN' as const }));
    service.list.and.returnValue(listResult);
    service.listPreparation.and.returnValue(of({ content: [] }));
    service.listNotifications.and.returnValue(of({ content: [], unreadCount: 0 }));
    service.openNotificationStream.and.returnValue({ onopen: null, onerror: null, addEventListener: jasmine.createSpy('addEventListener'), close: jasmine.createSpy('close') } as unknown as EventSource);
    service.markNotificationRead.and.returnValue(of(void 0));
    service.openNotificationStream.and.returnValue({ onopen: null, onerror: null, addEventListener: jasmine.createSpy('addEventListener'), close: jasmine.createSpy('close') } as unknown as EventSource);
    TestBed.configureTestingModule({
      declarations: [AdminOrdersComponent],
      imports: [FormsModule],
      providers: [
        { provide: OrderService, useValue: service },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    });
    fixture = TestBed.createComponent(AdminOrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('loads the notification inbox and unread count', () => {
    service = jasmine.createSpyObj<OrderService>('OrderService', ['getCurrentUser', 'list', 'listPreparation', 'updateStatus', 'listNotifications', 'markNotificationRead', 'openNotificationStream']);
    service.getCurrentUser.and.returnValue(of({ authenticated: true, username: 'admin', role: 'ADMIN' }));
    service.list.and.returnValue(of(page([])));
    service.listPreparation.and.returnValue(of({ content: [] }));
    service.listNotifications.and.returnValue(of({ content: [{
      id: 8, eventType: 'ORDER_ACCEPTED', orderId: 42, preparationStation: 'BAR',
      status: 'NEW', summary: 'Yeni sipariş #42 · Bar', createdAt: '2026-12-04T10:00:00Z', readAt: null
    }], unreadCount: 1 }));
    TestBed.configureTestingModule({
      declarations: [AdminOrdersComponent], imports: [FormsModule],
      providers: [{ provide: OrderService, useValue: service },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }]
    });
    fixture = TestBed.createComponent(AdminOrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    expect(component.unreadNotificationCount).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Yeni sipariş #42 · Bar');
    component.ngOnDestroy();
  });

  it('locks a kitchen staff session to its own preparation queue', () => {
    service = jasmine.createSpyObj<OrderService>('OrderService', ['getCurrentUser', 'list', 'listPreparation', 'updateStatus', 'listNotifications', 'markNotificationRead', 'openNotificationStream']);
    service.getCurrentUser.and.returnValue(of({
      authenticated: true, username: 'kitchen.user', displayName: 'Kitchen User',
      role: 'KITCHEN' as const, locationId: 7, locationName: 'Şemsiye 07'
    }));
    service.list.and.returnValue(of(page([])));
    service.listPreparation.and.returnValue(of({ content: [] }));
    service.listNotifications.and.returnValue(of({ content: [], unreadCount: 0 }));
    TestBed.configureTestingModule({
      declarations: [AdminOrdersComponent], imports: [FormsModule],
      providers: [{ provide: OrderService, useValue: service },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }]
    });
    fixture = TestBed.createComponent(AdminOrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(service.listNotifications).toHaveBeenCalledWith(30);
    expect(component.activeView).toBe('KITCHEN');
    expect(service.listPreparation).toHaveBeenCalledWith('KITCHEN', null);
    expect(service.list).not.toHaveBeenCalled();
    component.setView('BAR');
    expect(component.activeView).toBe('KITCHEN');
    expect(fixture.nativeElement.textContent).toContain('Mutfak Görevleri');
    component.ngOnDestroy();
  });

  it('waiter can only transition a ready order to delivered', () => {
    setup();
    component.isAdmin = false;
    component.isStaff = true;
    component.currentUser = { authenticated: true, username: 'waiter.user', role: 'WAITER' };
    expect(component.allowedTransitions(order(1, 'READY'))).toEqual(['DELIVERED']);
    expect(component.allowedTransitions(order(1, 'NEW'))).toEqual([]);
  });

  it('lists orders with table, items, total, note and status', () => {
    setup();
    const text = fixture.nativeElement.textContent;
    expect(service.list).toHaveBeenCalledWith(0, 20, null);
    expect(text).toContain('#1');
    expect(text).toContain('T-1');
    expect(text).toContain('2 × Coffee');
    expect(text).toContain('70');
    expect(text).toContain('extra ice');
    expect(text).toContain('29.11.2026');
  });

  it('only offers allowed transitions', () => {
    setup();
    expect(component.allowedTransitions(order(1, 'NEW'))).toEqual(['PREPARING', 'CANCELLED']);
    expect(component.allowedTransitions(order(1, 'PREPARING'))).toEqual(['READY', 'CANCELLED']);
    expect(component.allowedTransitions(order(1, 'READY'))).toEqual(['DELIVERED', 'CANCELLED']);
    expect(component.allowedTransitions(order(1, 'DELIVERED'))).toEqual([]);
    expect(component.allowedTransitions(order(1, 'CANCELLED'))).toEqual([]);
    const cards = fixture.nativeElement.querySelectorAll('.order-card');
    expect(cards[0].querySelectorAll('.order-actions button').length).toBe(2);
    expect(cards[1].querySelectorAll('.order-actions button').length).toBe(0);
  });

  it('updates status and replaces the order in place', () => {
    setup();
    service.updateStatus.and.returnValue(of(order(1, 'PREPARING')));
    component.changeStatus(component.orders[0], 'PREPARING');
    expect(service.updateStatus).toHaveBeenCalledWith(1, 'PREPARING');
    expect(component.orders[0].status).toBe('PREPARING');
    expect(component.updatingId).toBeNull();
  });

  it('refuses an invalid transition without calling the API', () => {
    setup();
    component.changeStatus(component.orders[0], 'DELIVERED');
    component.changeStatus(component.orders[1], 'NEW');
    expect(service.updateStatus).not.toHaveBeenCalled();
  });

  it('reloads and reports on 409', () => {
    setup();
    service.updateStatus.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: {} })));
    service.list.calls.reset();
    component.changeStatus(component.orders[0], 'PREPARING');
    expect(component.updateError).toContain('#1');
    expect(service.list).toHaveBeenCalledTimes(1);
  });

  it('filters by status and resets to page 0', () => {
    setup(of(page([order(1, 'NEW')], 3)));
    component.goToPage(2);
    component.statusFilter = 'NEW';
    component.onFilterChange();
    expect(service.list).toHaveBeenCalledWith(0, 20, 'NEW');
  });

  it('paginates within bounds', () => {
    setup(of(page([order(1, 'NEW')], 3)));
    service.list.calls.reset();
    component.goToPage(1);
    expect(service.list).toHaveBeenCalledWith(1, 20, null);
    component.goToPage(3);
    component.goToPage(-1);
    expect(service.list).toHaveBeenCalledTimes(1);
  });

  it('shows empty state', () => {
    setup(of(page([])));
    expect(fixture.nativeElement.querySelector('.no-items')).toBeTruthy();
  });

  it('shows a login prompt on 401/403', () => {
    setup(throwError(() => new HttpErrorResponse({ status: 401 })) as any);
    expect(component.unauthorized).toBeTrue();
    expect(fixture.nativeElement.querySelector('.alert-error')).toBeTruthy();
  });

  it('shows a retry on server errors', () => {
    setup(throwError(() => new HttpErrorResponse({ status: 500 })) as any);
    expect(component.unauthorized).toBeFalse();
    expect(component.errorMessage).toBeTruthy();
  });
});
