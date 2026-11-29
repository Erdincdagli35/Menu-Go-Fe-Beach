import { Component } from '@angular/core';
import { ActivatedRoute, Router} from '@angular/router';

import { BeachCategory } from '../model/beach-category';
import { BeachMenuResponse } from '../model/beach-menu-response';
import { MenuService } from '../service/menu-service';
import { CartService } from '../service/cart-service';
import { describeOrderError, OrderService } from '../service/order-service';
import { MAX_NOTE_LENGTH, MAX_QUANTITY, Order, TABLE_CODE_PATTERN } from '../model/order';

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
    tableCode: string | null = null;
    note: string = '';
    readonly maxNoteLength = MAX_NOTE_LENGTH;
    readonly maxQuantity = MAX_QUANTITY;
    isSubmitting = false;
    orderError = '';
    placedOrder: Order | null = null;

    constructor(private menuService: MenuService,
                private route: ActivatedRoute, private router: Router,
                public cart: CartService, private orderService: OrderService
    ) {}

    ngOnInit(): void {
      this.tableCode = this.parseTableCode(this.route.snapshot?.queryParamMap?.get('table'));
      this.fetchMenu();
    }

    /** Provisional QR contract: ?table=T-12. Returns null when missing or invalid. */
    parseTableCode(raw: string | null | undefined): string | null {
      const value = (raw ?? '').trim();
      return TABLE_CODE_PATTERN.test(value) ? value : null;
    }

    get en(): boolean {
      return this.currentLang === 'EN';
    }

    get canSubmit(): boolean {
      return !!this.tableCode && this.cart.lines.length > 0 && !this.isSubmitting
        && this.note.length <= MAX_NOTE_LENGTH;
    }

    addToCart(item: BeachMenuResponse): void {
      this.placedOrder = null;
      this.orderError = '';
      if (!this.cart.add(item)) {
        this.orderError = this.en ? `Maximum ${MAX_QUANTITY} per product.` : `Ürün başına en fazla ${MAX_QUANTITY} adet.`;
      }
    }

    submitOrder(): void {
      if (!this.canSubmit || !this.tableCode) { return; }
      this.isSubmitting = true;
      this.orderError = '';
      const note = this.note.trim();
      this.orderService.create({
        tableCode: this.tableCode,
        lang: this.currentLang,
        ...(note ? { note } : {}),
        items: this.cart.lines.map(l => ({ productId: l.productId, quantity: l.quantity }))
      }).subscribe({
        next: order => {
          this.isSubmitting = false;
          this.placedOrder = order;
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

    navigateToAdminPanel() {
    this.router.navigate(['admin/login']).then(() => {
        window.location.reload();
      });
  }
}
