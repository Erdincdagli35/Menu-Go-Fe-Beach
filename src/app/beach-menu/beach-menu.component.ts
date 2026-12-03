import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router} from '@angular/router';
import { BeachCategory } from '../model/beach-category';
import { BeachMenuResponse } from '../model/beach-menu-response';
import { MenuService } from '../service/menu-service';
import { CartService } from '../service/cart-service';
import { describeOrderError, OrderService } from '../service/order-service';
import { MAX_LOCATION_TOKEN_LENGTH, MAX_NOTE_LENGTH, MAX_QUANTITY, Order } from '../model/order';
import { BUILD_INFO } from '../build-info';

@Component({ selector: 'app-beach-menu', templateUrl: './beach-menu.component.html', styleUrls: ['./beach-menu.component.css'] })
export class BeachMenuComponent {
  readonly buildInfo = BUILD_INFO;
  menuItems: BeachMenuResponse[] = [];
  isLoading = true;
  hasError = false;
  categories = Object.values(BeachCategory);
  selectedCategory: BeachCategory | null = null;
  currentLang = 'TR';
  note = '';
  readonly maxNoteLength = MAX_NOTE_LENGTH;
  readonly maxQuantity = MAX_QUANTITY;
  isSubmitting = false;
  orderError = '';
  placedOrder: Order | null = null;
  locationName = '';
  locationToken = '';
  isResolvingLocation = false;
  /** 'invalid' = backend said 404 (unknown, revoked or inactive QR); 'unverified' = could not be checked (network/5xx). Both block ordering. */
  locationState: 'none' | 'ok' | 'invalid' | 'unverified' | 'sessionExpired' = 'none';
  /** True when the order is rejected because the QR is no longer valid; the cart is kept. */
  get locationError(): string {
    if (this.locationState === 'invalid') { return this.en ? 'This QR code is invalid or inactive. Please ask staff for help.' : 'Bu QR kod geçersiz veya devre dışı. Lütfen personelden yardım isteyin.'; }
    if (this.locationState === 'unverified') { return this.en ? 'We could not create a customer session. Check your connection and try again.' : 'Müşteri oturumu oluşturulamadı. Bağlantınızı kontrol edip tekrar deneyin.'; }
    if (this.locationState === 'sessionExpired') { return this.en ? 'Your ordering session expired. Please retry, then place your order again.' : 'Sipariş oturumunuzun süresi doldu veya oturum doğrulanamadı. Yeniden deneyip siparişinizi tekrar gönderin.'; }
    return '';
  }
  /** No verified umbrella: the menu can be browsed, but order submission requires a QR session. */
  get hasNoLocation(): boolean { return !this.locationToken && !this.isResolvingLocation; }
  private readonly categoryImages: Record<string, string> = {
    Burgers: 'https://images.unsplash.com/photo-1555658094-ca794654362c?auto=format&fit=crop&w=900&q=85',
    ColdDrinks: 'https://images.unsplash.com/photo-1631308492942-3a713d7fd02e?auto=format&fit=crop&w=900&q=85',
    HotDrinks: 'https://images.unsplash.com/photo-1780145968658-beedcf9e8119?auto=format&fit=crop&w=900&q=85',
    Snacks: 'https://images.unsplash.com/photo-1687573980156-c86ba19d29c6?auto=format&fit=crop&w=900&q=85',
    Beer: 'https://images.unsplash.com/photo-1766589221001-96f4ecd3b6a2?auto=format&fit=crop&w=900&q=85',
    Sandawichs: 'https://images.unsplash.com/photo-1555658094-ca794654362c?auto=format&fit=crop&w=900&q=85'
  };
  constructor(private menuService: MenuService, private route: ActivatedRoute, private router: Router, public cart: CartService, private orderService: OrderService) {}
  ngOnInit(): void {
    // Only the opaque `spot` token is trusted. Anything else in the query string (e.g. a sample ?table=T-12) is ignored.
    const token = (this.route.snapshot.queryParamMap.get('spot') ?? '').trim();
    if (token) {
      this.locationToken = token;
      this.resolveLocation();
    }
    this.fetchMenu();
  }
  resolveLocation(): void {
    if (!this.locationToken) return;
    this.locationName = '';
    this.orderService.clearCustomerSession();
    if (this.locationToken.length > MAX_LOCATION_TOKEN_LENGTH) { this.locationState = 'invalid'; return; }
    this.isResolvingLocation = true;
    this.locationState = 'none';
    this.orderService.resolveLocation(this.locationToken).subscribe({
      next: location => { this.locationName = location.displayName; this.locationState = 'ok'; this.isResolvingLocation = false; },
      error: (err: HttpErrorResponse) => { this.locationState = err?.status === 404 ? 'invalid' : 'unverified'; this.isResolvingLocation = false; }
    });
  }
  get en(): boolean { return this.currentLang === 'EN'; }
  get canSubmit(): boolean { return this.cart.lines.length > 0 && !this.isSubmitting && !this.isResolvingLocation && this.locationState === 'ok' && this.note.length <= MAX_NOTE_LENGTH; }
  getProductImage(item: BeachMenuResponse): string { return item.imageUrl || this.categoryImages[item.category] || this.categoryImages['Snacks']; }
  hideBrokenImage(event: Event): void { (event.target as HTMLImageElement).hidden = true; }
  scrollToCart(): void { document.getElementById('cart')?.scrollIntoView({ block: 'start' }); }
  addToCart(item: BeachMenuResponse): void {
    this.placedOrder = null; this.orderError = '';
    if (!this.cart.add(item)) this.orderError = this.en ? `Maximum ${MAX_QUANTITY} per product.` : `Ürün başına en fazla ${MAX_QUANTITY} adet.`;
  }
  submitOrder(): void {
    if (!this.canSubmit) return;
    this.isSubmitting = true; this.orderError = '';
    const note = this.note.trim();
    this.orderService.create({ lang: this.currentLang, ...(note ? { note } : {}), items: this.cart.lines.map(l => ({ productId: l.productId, quantity: l.quantity })) }).subscribe({
      next: order => { this.isSubmitting = false; this.placedOrder = order; if (order.trackingToken) { try { sessionStorage.setItem('orderTrackingToken:' + order.id, order.trackingToken); } catch { /* browser storage may be unavailable */ } } this.cart.clear(); this.note = ''; },
      error: err => {
        this.isSubmitting = false;
        // A 404 on an order that carries a QR token means the QR was revoked/deactivated since it was scanned; the cart is kept.
        if (this.locationToken && err?.status === 404) { this.locationState = 'invalid'; this.orderError = ''; return; }
        if (err?.status === 401) {
          this.orderService.clearCustomerSession();
          this.locationName = '';
          this.locationState = 'sessionExpired';
          this.orderError = '';
          return;
        }
        this.orderError = describeOrderError(err, this.currentLang);
      }
    });
  }
  fetchMenu(): void {
    this.isLoading = true;
    this.menuService.getBeachMenuList(this.currentLang).subscribe({
      next: data => { this.menuItems = data; this.isLoading = false; this.hasError = false; this.selectedCategory = this.categories[0]; },
      error: err => { console.error('Menü verisi çekilemedi', err); this.hasError = true; this.isLoading = false; }
    });
  }
  changeLanguage(lang: string): void { if (this.currentLang !== lang) { this.currentLang = lang; this.fetchMenu(); } }
  getCategoryLabel(category: BeachCategory): string {
    if (this.currentLang === 'EN') {
      switch (category) { case BeachCategory.Burgers: return 'Burgers'; case BeachCategory.ColdDrinks: return 'Cold Drinks'; case BeachCategory.HotDrinks: return 'Hot Drinks'; case BeachCategory.Sandawichs: return 'Sandwiches'; case BeachCategory.Snacks: return 'Snacks'; case BeachCategory.Beer: return 'Beer'; }
    } else {
      switch (category) { case BeachCategory.Burgers: return 'Burgerler'; case BeachCategory.ColdDrinks: return 'Soğuk İçecekler'; case BeachCategory.HotDrinks: return 'Sıcak İçecekler'; case BeachCategory.Sandawichs: return 'Tostlar'; case BeachCategory.Snacks: return 'Atıştırmalıklar'; case BeachCategory.Beer: return 'Biralar'; }
    }
    return category;
  }
  getItemsByCategory(category: BeachCategory): BeachMenuResponse[] { return this.menuItems.filter(item => item.category === category); }
  selectCategory(category: BeachCategory): void { this.selectedCategory = category; }
  openOrderTracking(): void { if (this.placedOrder) this.router.navigate(['/order', this.placedOrder.id]); }
  navigateToAdminPanel(): void { this.router.navigate(['admin/login']).then(() => window.location.reload()); }
}
