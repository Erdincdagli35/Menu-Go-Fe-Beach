import { Component } from '@angular/core';
import { ActivatedRoute, Router} from '@angular/router';
import { MenuItem } from '../model/menu';
import { BeachMenuResponse } from '../model/beach-menu-response';
import { MenuService } from '../service/menu-service';
import { Category } from '../model/category';
import { BeachMenu } from '../model/beach-menu';
import { BUILD_INFO } from '../build-info';

@Component({
  selector: 'app-admin-product-control',
  templateUrl: './admin-product-control.component.html',
  styleUrls: ['./admin-product-control.component.css']
})
export class AdminProductControlComponent {
  readonly buildInfo = BUILD_INFO;
  isLoading = true;
  hasError = false;
  items: BeachMenuResponse[] = [];
  currentLang = 'TR';
  private readonly categoryImages: Record<string, string> = {
    Burgers: 'https://images.unsplash.com/photo-1555658094-ca794654362c?auto=format&fit=crop&w=360&q=80',
    ColdDrinks: 'https://images.unsplash.com/photo-1631308492942-3a713d7fd02e?auto=format&fit=crop&w=360&q=80',
    HotDrinks: 'https://images.unsplash.com/photo-1780145968658-beedcf9e8119?auto=format&fit=crop&w=360&q=80',
    Snacks: 'https://images.unsplash.com/photo-1687573980156-c86ba19d29c6?auto=format&fit=crop&w=360&q=80',
    Beer: 'https://images.unsplash.com/photo-1766589221001-96f4ecd3b6a2?auto=format&fit=crop&w=360&q=80',
    Sandawichs: 'https://images.unsplash.com/photo-1555658094-ca794654362c?auto=format&fit=crop&w=360&q=80'
  };
  constructor(private menuService: MenuService, private route: ActivatedRoute, private router: Router) {}
  ngOnInit(): void { this.loadItems(); }
  getProductImage(item: BeachMenuResponse): string { return item.imageUrl || this.categoryImages[item.category] || this.categoryImages['Snacks']; }
  loadItems(): void {
    this.isLoading = true;
    this.menuService.getBeachMenuList(this.currentLang).subscribe({
      next: data => { this.items = data; this.isLoading = false; this.hasError = false; },
      error: err => { console.error('Menü verisi çekilemedi', err); this.hasError = true; this.isLoading = false; }
    });
  }
  addItem(): void { this.router.navigate(['menu/create']); }
  goToOrders(): void { this.router.navigate(['admin/orders']); }
  goToStaff(): void { this.router.navigate(['admin/staff']); }
  goToMenu(): void { this.router.navigate(['menu/beach']); }
  editItem(id: number): void { this.router.navigate(['menu/edit', id]); }
  deleteItem(id: number): void {
    if (!confirm('Silmek istediğine emin misin?')) return;
    this.menuService.delete(id).subscribe({
      next: () => { this.items = this.items.filter(i => i.id !== id); },
      error: err => { console.error('Silme hatası:', err); alert('Silme işlemi başarısız!'); }
    });
  }
}
