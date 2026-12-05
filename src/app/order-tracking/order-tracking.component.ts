import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, Subscription, catchError, exhaustMap, interval, startWith } from 'rxjs';
import { OrderStatus, TrackedOrder } from '../model/order';
import { OrderService } from '../service/order-service';

@Component({
  selector: 'app-order-tracking',
  templateUrl: './order-tracking.component.html',
  styleUrls: ['./order-tracking.component.css']
})
export class OrderTrackingComponent implements OnInit, OnDestroy {
  orderId = 0;
  order: TrackedOrder | null = null;
  error = '';
  loading = true;
  private polling?: Subscription;

  constructor(private route: ActivatedRoute, private orders: OrderService) {}

  ngOnInit(): void {
    this.orderId = Number(this.route.snapshot.paramMap.get('id'));
    let token = '';
    try { token = sessionStorage.getItem('orderTrackingToken:' + this.orderId) || ''; } catch { /* storage unavailable */ }
    if (!Number.isSafeInteger(this.orderId) || this.orderId < 1 || !token) {
      this.loading = false;
      this.error = 'Bu sipariş bu tarayıcı oturumunda bulunamadı. Sipariş QR ekranından tekrar açın.';
      return;
    }
    // Keep the guest order detail near-live without overlapping slow requests.
    this.polling = interval(3000).pipe(
      startWith(0),
      exhaustMap(() => this.orders.trackOrder(this.orderId, token).pipe(
        catchError(() => {
          this.loading = false;
          this.error = 'Bağlantı bekleniyor. Sipariş durumu otomatik yeniden denenecek.';
          return EMPTY;
        })
      ))
    ).subscribe({
      next: value => { this.order = value; this.loading = false; this.error = ''; }
    });
  }

  ngOnDestroy(): void { this.polling?.unsubscribe(); }

  get statusLabel(): string {
    const labels: Record<OrderStatus, string> = {
      NEW: 'Sipariş alındı', PREPARING: 'Hazırlanıyor', READY: 'Hazır',
      DELIVERED: 'Teslim edildi', CANCELLED: 'İptal edildi'
    };
    return this.order ? labels[this.order.status] : '';
  }
}
