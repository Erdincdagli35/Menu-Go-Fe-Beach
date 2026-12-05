import { Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { Router } from '@angular/router';

import { Order, ORDER_STATUSES, ORDER_TRANSITIONS, OrderStatus, PreparationTask, PreparationStation, PreparationTaskStatus, OrderNotification } from '../model/order';
import { CurrentUser, describeOrderError, OrderService } from '../service/order-service';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.css']
})
export class AdminOrdersComponent implements OnInit, OnDestroy {
  currentUser: CurrentUser | null = null;
  isAdmin = false;
  isStaff = false;
  orders: Order[] = [];
  statuses = ORDER_STATUSES;
  statusFilter: OrderStatus | '' = '';
  page = 0;
  size = 20;
  totalPages = 0;
  totalElements = 0;
  isLoading = true;
  errorMessage = '';
  updatingId: number | null = null;
  updateError = '';
  unauthorized = false;
  activeView: 'ORDERS' | PreparationStation = 'ORDERS';
  preparationTasks: PreparationTask[] = [];
  preparationUpdatingId: number | null = null;
  preparationStatuses: PreparationTaskStatus[] = ['NEW', 'PREPARING', 'READY', 'CANCELLED'];
  preparationStatusFilter: PreparationTaskStatus | '' = '';
  notifications: OrderNotification[] = [];
  unreadNotificationCount = 0;
  notificationError = '';
  notificationLoading = false;
  notificationLive = false;
  private notificationPoll?: Subscription;
  private notificationStream?: EventSource;

  constructor(private orderService: OrderService, private router: Router, private zone: NgZone) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.orderService.getCurrentUser().subscribe({
      next: user => {
        this.currentUser = user;
        this.isAdmin = user.role === 'ADMIN';
        this.isStaff = !this.isAdmin;
        if (user.role === 'BAR' || user.role === 'KITCHEN') this.activeView = user.role;
        if (user.role === 'WAITER') this.statusFilter = 'READY';
        this.load();
        // The backend applies role/station permissions; operational queues span all locations.
        this.loadNotifications();
        // SSE delivers changes immediately; the slower poll is retained as a recovery safety net.\n        this.notificationStream = this.orderService.openNotificationStream();\n        this.notificationStream.onopen = () => this.zone.run(() => this.notificationLive = true);\n        this.notificationStream.onerror = () => this.zone.run(() => this.notificationLive = false);\n        this.notificationStream.addEventListener('notification', () => this.zone.run(() => {\n          this.notificationLive = true;\n          this.loadNotifications(true);\n          this.load();\n        }));\n        this.notificationPoll = interval(30000).subscribe(() => { this.loadNotifications(true); this.load(); });
      },
      error: err => {
        this.isLoading = false;
        this.unauthorized = err?.status === 401 || err?.status === 403;
        this.errorMessage = describeOrderError(err);
      }
    });
  }

  ngOnDestroy(): void {
    this.notificationPoll?.unsubscribe();\n    this.notificationStream?.close();
  }

  loadNotifications(silent = false): void {
    if (!silent) this.notificationLoading = true;
    this.orderService.listNotifications(30).subscribe({
      next: response => {
        this.notifications = response.content;
        this.unreadNotificationCount = response.unreadCount;
        this.notificationError = '';
        this.notificationLoading = false;
      },
      error: err => {
        if (!silent) this.notificationError = describeOrderError(err);
        this.notificationLoading = false;
      }
    });
  }

  markNotificationRead(notification: OrderNotification): void {
    if (notification.readAt) return;
    this.orderService.markNotificationRead(notification.id).subscribe({
      next: () => {
        const readAt = new Date().toISOString();
        this.notifications = this.notifications.map(item => item.id === notification.id ? { ...item, readAt } : item);
        this.unreadNotificationCount = Math.max(0, this.unreadNotificationCount - 1);
      },
      error: err => this.notificationError = describeOrderError(err)
    });
  }

  load(): void {
    if (this.activeView !== 'ORDERS') {
      this.loadPreparation();
      return;
    }
    this.isLoading = true;
    this.errorMessage = '';
    this.unauthorized = false;
    this.orderService.list(this.page, this.size, this.statusFilter || null).subscribe({
      next: res => {
        this.orders = res.content;
        this.totalPages = res.totalPages;
        this.totalElements = res.totalElements;
        this.isLoading = false;
      },
      error: err => {
        this.unauthorized = err?.status === 401 || err?.status === 403;
        this.errorMessage = describeOrderError(err);
        this.orders = [];
        this.isLoading = false;
      }
    });
  }

  onFilterChange(): void {
    this.page = 0;
    this.load();
  }

  goToPage(page: number): void {
    if (page < 0 || (this.totalPages > 0 && page >= this.totalPages) || page === this.page) { return; }
    this.page = page;
    this.load();
  }

  setView(view: 'ORDERS' | PreparationStation): void {
    if (this.isStaff) {
      const role = this.currentUser?.role;
      if (role === 'BAR' && view !== 'BAR') return;
      if (role === 'KITCHEN' && view !== 'KITCHEN') return;
      if (role === 'WAITER' && view !== 'ORDERS') return;
    }
    if (this.activeView === view) return;
    this.activeView = view;
    this.page = 0;
    this.errorMessage = '';
    this.updateError = '';
    this.load();
  }

  loadPreparation(): void {
    const station = this.activeView as PreparationStation;
    this.isLoading = true;
    this.errorMessage = '';
    this.unauthorized = false;
    this.orderService.listPreparation(station, this.preparationStatusFilter || null).subscribe({
      next: res => {
        this.preparationTasks = res.content;
        this.isLoading = false;
      },
      error: err => {
        this.unauthorized = err?.status === 401 || err?.status === 403;
        this.errorMessage = describeOrderError(err);
        this.preparationTasks = [];
        this.isLoading = false;
      }
    });
  }

  allowedPreparationTransitions(task: PreparationTask): PreparationTaskStatus[] {
    if (task.status === 'NEW') return ['PREPARING', 'CANCELLED'];
    if (task.status === 'PREPARING') return ['READY', 'CANCELLED'];
    return [];
  }

  changePreparationStatus(task: PreparationTask, status: PreparationTaskStatus): void {
    if (this.preparationUpdatingId !== null || !this.allowedPreparationTransitions(task).includes(status)) return;
    this.preparationUpdatingId = task.orderId;
    this.updateError = '';
    this.orderService.updatePreparationStatus(task.orderId, task.station, status).subscribe({
      next: () => {
        this.preparationUpdatingId = null;
        this.loadPreparation();
      },
      error: err => {
        this.preparationUpdatingId = null;
        this.updateError = `Sipariş #${task.orderId}: ${describeOrderError(err)}`;
        if (err?.status === 409) this.loadPreparation();
      }
    });
  }

  allowedTransitions(order: Order): OrderStatus[] {
    if (this.isAdmin || this.currentUser?.role === 'MANAGER') return ORDER_TRANSITIONS[order.status] ?? [];
    if (this.currentUser?.role === 'WAITER' && order.status === 'READY') return ['DELIVERED'];
    return [];
  }

  changeStatus(order: Order, status: OrderStatus): void {
    if (this.updatingId !== null || !this.allowedTransitions(order).includes(status)) { return; }
    this.updatingId = order.id;
    this.updateError = '';
    this.orderService.updateStatus(order.id, status).subscribe({
      next: updated => {
        this.updatingId = null;
        if (this.statusFilter && updated.status !== this.statusFilter) {
          this.orders = this.orders.filter(o => o.id !== order.id);
        } else {
          this.orders = this.orders.map(o => o.id === order.id ? updated : o);
        }
      },
      error: err => {
        this.updatingId = null;
        this.updateError = `#${order.id}: ${describeOrderError(err)}`;
        if (err?.status === 409) { this.load(); }
      }
    });
  }

  goToProducts(): void {
    this.router.navigate(['admin/product-control']);
  }

  goToStaff(): void {
    this.router.navigate(['admin/staff']);
  }

  goToLogin(): void {
    this.router.navigate(['admin/login']);
  }
}
