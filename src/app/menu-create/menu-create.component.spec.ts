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
      beachCategory: BeachCategory.Burgers,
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
      beachCategory: BeachCategory.Burgers,
      translations: [
        { lang: 'TR', name: 'Burger', description: 'Türkçe açıklama' },
        { lang: 'EN', name: 'Burger', description: 'English description' }
      ]
    });
    expect(component.submitting).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['admin/product-control']);
  });

  it('resets submitting when the create request fails', () => {
    spyOn(window, 'alert');
    component.form.setValue({
      price: 100,
      imageUrl: '',
      beachCategory: 'Snacks',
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
