import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { Order, ORDER_STATUSES, ORDER_TRANSITIONS, OrderStatus } from '../model/order';
import { describeOrderError, OrderService } from '../service/order-service';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.css']
})
export class AdminOrdersComponent implements OnInit {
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

  constructor(private orderService: OrderService, private router: Router) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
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

  allowedTransitions(order: Order): OrderStatus[] {
    return ORDER_TRANSITIONS[order.status] ?? [];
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
