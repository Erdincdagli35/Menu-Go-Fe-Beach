import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MenuService } from '../service/menu-service';
import { BeachCategory } from '../model/beach-category';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
@Component({ selector: 'app-menu-edit', standalone: true, imports: [ReactiveFormsModule, CommonModule], templateUrl: './menu-edit.component.html', styleUrls: ['./menu-edit.component.css'] })
export class MenuEditComponent implements OnInit {
  form: FormGroup; id!: number; submitting = false; beachCategory: string[] = []; filteredCategories: string[] = []; dropdownOpen = false;
  constructor(private fb: FormBuilder, private menuService: MenuService, private route: ActivatedRoute, private router: Router) {
    this.form = this.fb.group({ price: [0], imageUrl: ['', [Validators.maxLength(2048), Validators.pattern(/^https:\/\/.+/i)]], unitLabel: ['adet', [Validators.maxLength(32)]], beachCategory: [''], preparationStation: ['KITCHEN', Validators.required], translations: this.fb.array([]) });
  }
  ngOnInit(): void { this.id = Number(this.route.snapshot.paramMap.get('id')); if (!this.id) { alert('Geçersiz ürün id'); this.router.navigate(['admin/product-control']); return; } this.loadCategoriesFromEnum(); this.getItem(); }
  private loadCategoriesFromEnum(): void { this.beachCategory = Object.values(BeachCategory).filter(v => typeof v === 'string') as string[]; this.filteredCategories = [...this.beachCategory]; }
  get translations(): FormArray { return this.form.get('translations') as FormArray; }
  get price() { return this.form.get('price'); }
  createTranslation(t: any): FormGroup { return this.fb.group({ id: [t.id], lang: [t.lang], name: [t.name, Validators.required], description: [t.description] }); }
  getItem(): void { this.menuService.getById(this.id).subscribe({ next: res => { this.form.patchValue({ price: res.price, beachCategory: res.beachCategory, imageUrl: res.imageUrl || '', unitLabel: res.unitLabel || '',
          preparationStation: res.preparationStation || this.defaultStationForCategory(res.beachCategory) }); const arr = this.translations; arr.clear(); if (res.translations?.length) res.translations.forEach(t => arr.push(this.createTranslation(t))); else { arr.push(this.createTranslation({ lang: 'TR', name: '', description: '' })); arr.push(this.createTranslation({ lang: 'EN', name: '', description: '' })); } }, error: () => { alert('Ürün bulunamadı'); this.router.navigate(['admin/product-control']); } }); }
  private defaultStationForCategory(category: string): 'BAR' | 'KITCHEN' {
    return ['HotDrinks', 'ColdDrinks', 'Beer'].includes(category) ? 'BAR' : 'KITCHEN';
  }
  toggleDropdown(): void { this.dropdownOpen = !this.dropdownOpen; }
  selectCategory(beachCategory: string): void {
    this.form.get('beachCategory')?.setValue(beachCategory);
    this.form.get('preparationStation')?.setValue(this.defaultStationForCategory(beachCategory));
    this.dropdownOpen = false;
  }
  submit(): void { if (this.form.invalid) { this.form.markAllAsTouched(); return; } this.submitting = true; const payload = { price: this.form.value.price, beachCategory: this.form.value.beachCategory, preparationStation: this.form.value.preparationStation, imageUrl: this.form.value.imageUrl || '', unitLabel: this.form.value.unitLabel || null, translations: this.form.value.translations }; this.menuService.edit(this.id, payload).subscribe({ next: () => { this.router.navigate(['admin/product-control']); }, error: err => { this.submitting = false; alert('Güncelleme hatası: ' + (err.message || err)); } }); }
  cancel(): void { this.router.navigate(['admin/product-control']); }
}
