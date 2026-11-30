import { Component } from '@angular/core';
import { ActivatedRoute, Router} from '@angular/router';

import { BeachCategory } from '../model/beach-category';
import { BeachMenuResponse } from '../model/beach-menu-response';
import { MenuService } from '../service/menu-service';
import { CartService } from '../service/cart-service';
import { describeOrderError, OrderService } from '../service/order-service';
import { MAX_NOTE_LENGTH, MAX_QUANTITY, Order } from '../model/order';

@Component({
  selector: 'app-beach-menu',
  templateUrl: './beach-menu.component.html',
  styleUrls: ['./beach-menu.component.css']
})
export class BeachMenuComponent {
  menuItems: BeachMenuResponse[] = [];
    isLoading: boolean = true;
    hasError: boolean = false;
    categories = Object.values(BeachCategory);
    selectedCategory: BeachCategory | null = null;
    currentLang: string = 'TR' ;

    isAdminMode: boolean = false ;
    showAdminLogin: boolean = false ;
    adminPassword: string = "" ;

    // Order flow
    note: string = '';
    readonly maxNoteLength = MAX_NOTE_LENGTH;
    readonly maxQuantity = MAX_QUANTITY;
    isSubmitting = false;
    orderError = '';
    placedOrder: Order | null = null;
    locationName = '';
    locationToken = '';
    isResolvingLocation = false;
    locationError = '';

    constructor(private menuService: MenuService,
                private route: ActivatedRoute, private router: Router,
                public cart: CartService, private orderService: OrderService
    ) {}

    ngOnInit(): void {
      const token = this.route.snapshot.queryParamMap.get('spot');
      if (token) {
        this.locationToken = token;
        this.isResolvingLocation = true;
        this.orderService.resolveLocation(token).subscribe({
          next: location => { this.locationName = location.displayName; this.isResolvingLocation = false; },
          error: () => { this.locationError = this.en ? 'This QR code is invalid or inactive. Please ask staff for help.' : 'Bu QR kod geçersiz veya devre dışı. Lütfen personelden yardım isteyin.'; this.isResolvingLocation = false; }
        });
      }
      this.fetchMenu();
    }

    get en(): boolean {
      return this.currentLang === 'EN';
    }

    get canSubmit(): boolean {
      return this.cart.lines.length > 0 && !this.isSubmitting && !this.isResolvingLocation && !this.locationError
        && this.note.length <= MAX_NOTE_LENGTH;
    }

    scrollToCart(): void {
      document.getElementById('cart')?.scrollIntoView({ block: 'start' });
    }

    addToCart(item: BeachMenuResponse): void {
      this.placedOrder = null;
      this.orderError = '';
      if (!this.cart.add(item)) {
        this.orderError = this.en ? `Maximum ${MAX_QUANTITY} per product.` : `Ürün başına en fazla ${MAX_QUANTITY} adet.`;
      }
    }

    submitOrder(): void {
      if (!this.canSubmit) { return; }
      this.isSubmitting = true;
      this.orderError = '';
      const note = this.note.trim();
      this.orderService.create({
        lang: this.currentLang,
        ...(note ? { note } : {}),
        ...(this.locationToken ? { locationToken: this.locationToken } : {}),
        items: this.cart.lines.map(l => ({ productId: l.productId, quantity: l.quantity }))
      }).subscribe({
        next: order => {
          this.isSubmitting = false;
          this.placedOrder = order;
          if (order.trackingToken) {
            try { sessionStorage.setItem('orderTrackingToken:' + order.id, order.trackingToken); } catch { /* browser storage may be unavailable */ }
          }
          this.cart.clear();
          this.note = '';
        },
        error: err => {
          // Keep the cart so the customer can fix it and retry.
          this.isSubmitting = false;
          this.orderError = describeOrderError(err, this.currentLang);
        }
      });
    }

    fetchMenu(): void {
      this.isLoading = true;
      this.menuService.getBeachMenuList(this.currentLang).subscribe({
        next: (data) => {
          this.menuItems = data;
          this.isLoading = false;
          this.hasError = false;
          this.selectedCategory = this.categories[0];
        },
        error: (err) => {
          console.error('Menü verisi çekilemedi', err);
          this.hasError = true;
          this.isLoading = false;
        }
      });
    }

    changeLanguage(lang: string): void {
      if (this.currentLang !== lang) {
        this.currentLang = lang;
        this.fetchMenu(); // ✅ API tekrar çağırılır
      }
    }

    getCategoryLabel(category: BeachCategory): string {
      if (this.currentLang === 'EN') {
        switch (category) {
          case BeachCategory.Burgers: return 'Burgers';
          case BeachCategory.ColdDrinks: return 'Cold Drinks';
          case BeachCategory.HotDrinks: return 'Hot Drinks';
          case BeachCategory.Sandawichs: return 'Sandawichs';
          case BeachCategory.Snacks: return 'Snacks';
          case BeachCategory.Beer: return 'Beer';
        }
      } else {
        switch (category) {
          case BeachCategory.Burgers: return 'Burgers';
          case BeachCategory.ColdDrinks: return 'Soğuk İçeçekler';
          case BeachCategory.HotDrinks: return 'Sıcak İçeçekler';
          case BeachCategory.Sandawichs: return 'Tostlar';
          case BeachCategory.Snacks: return 'Aparatifler';
          case BeachCategory.Beer: return 'Biralar';
        }
      }
      return category;
    }

    getItemsByCategory(category: BeachCategory): BeachMenuResponse[] {
      return this.menuItems.filter(item => item.category === category);
    }

    selectCategory(category: BeachCategory) {
      this.selectedCategory = category;
    }

    openOrderTracking(): void {
      if (this.placedOrder) this.router.navigate(['/order', this.placedOrder.id]);
    }

    navigateToAdminPanel() {
    this.router.navigate(['admin/login']).then(() => {
        window.location.reload();
      });
  }
}
