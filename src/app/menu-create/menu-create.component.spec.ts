import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { MenuCreateComponent } from './menu-create.component';
import { MenuService } from '../service/menu-service';
import { BeachCategory } from '../model/beach-category';

describe('MenuCreateComponent', () => {
  let component: MenuCreateComponent;
  let fixture: ComponentFixture<MenuCreateComponent>;
  let menuService: jasmine.SpyObj<MenuService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    menuService = jasmine.createSpyObj<MenuService>('MenuService', ['create']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [MenuCreateComponent],
      providers: [
        { provide: MenuService, useValue: menuService },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenuCreateComponent);
    component = fixture.componentInstance;
  });

  it('creates the component', () => {
    expect(component).toBeTruthy();
  });

  it('does not send an invalid product form', () => {
    component.submit();

    expect(menuService.create).not.toHaveBeenCalled();
    expect(component.form.touched).toBeTrue();
  });

  it('submits price, category and TR/EN translations, then navigates to admin', () => {
    component.form.setValue({
      price: 232,
      imageUrl: '',
      unitLabel: 'adet',
      beachCategory: BeachCategory.Burgers,
      preparationStation: 'KITCHEN',
      translations: [
        { lang: 'TR', name: 'Burger', description: 'Türkçe açıklama' },
        { lang: 'EN', name: 'Burger', description: 'English description' }
      ]
    });
    menuService.create.and.returnValue(of({ id: 24 } as any));

    component.submit();

    expect(menuService.create).toHaveBeenCalledWith({
      price: 232,
      imageUrl: '',
      unitLabel: 'adet',
      beachCategory: BeachCategory.Burgers,
      translations: [
        { lang: 'TR', name: 'Burger', description: 'Türkçe açıklama' },
        { lang: 'EN', name: 'Burger', description: 'English description' }
      ]
    });
    expect(component.submitting).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['admin/product-control']);
  });


  it('defaults hot and cold drinks and beer to BAR', () => {
    ['HotDrinks', 'ColdDrinks', 'Beer'].forEach(category => {
      component.selectCategory(category);
      expect(component.form.get('preparationStation')?.value).toBe('BAR');
    });
  });

  it('defaults food categories to KITCHEN and allows manual override', () => {
    ['Sandawichs', 'Snacks', 'Burgers'].forEach(category => {
      component.selectCategory(category);
      expect(component.form.get('preparationStation')?.value).toBe('KITCHEN');
    });
    component.form.get('preparationStation')?.setValue('BAR');
    expect(component.form.get('preparationStation')?.value).toBe('BAR');
  });

  it('resets submitting when the create request fails', () => {
    spyOn(window, 'alert');
    component.form.setValue({
      price: 100,
      imageUrl: '',
      unitLabel: 'adet',
      beachCategory: 'Snacks',
      preparationStation: 'KITCHEN',
      translations: [
        { lang: 'TR', name: 'Atıştırmalık', description: '' },
        { lang: 'EN', name: 'Snack', description: '' }
      ]
    });
    menuService.create.and.returnValue(throwError(() => new Error('server error')));

    component.submit();

    expect(component.submitting).toBeFalse();
    expect(window.alert).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
