import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';

import { BeachMenuComponent } from './beach-menu.component';
import { MenuService } from '../service/menu-service';
import { OrderService } from '../service/order-service';
import { CartService } from '../service/cart-service';
import { BeachCategory } from '../model/beach-category';

describe('BeachMenuComponent', () => {
  let component: BeachMenuComponent;
  let fixture: ComponentFixture<BeachMenuComponent>;
  let orderService: jasmine.SpyObj<OrderService>;
  let menuService: jasmine.SpyObj<MenuService>;
  const products = [
    { id: 1, name: 'Coffee', description: '', price: 50, category: BeachCategory.HotDrinks },
    { id: 2, name: 'Tea', description: '', price: 20, category: BeachCategory.HotDrinks }
  ];

  function setup(query: Record<string, string> = { table: 'T-12' }) {
    menuService = jasmine.createSpyObj<MenuService>('MenuService', ['getBeachMenuList']);
    menuService.getBeachMenuList.and.returnValue(of(products));
    orderService = jasmine.createSpyObj<OrderService>('OrderService', ['create']);
    TestBed.configureTestingModule({
      declarations: [BeachMenuComponent],
      imports: [FormsModule],
      providers: [
        { provide: MenuService, useValue: menuService },
        { provide: OrderService, useValue: orderService },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    });
    fixture = TestBed.createComponent(BeachMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.selectCategory(BeachCategory.HotDrinks);
    fixture.detectChanges();
  }

  it('should create and still render the menu', () => {
    setup();
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Coffee');
  });

  it('reads and validates the table code from ?table=', () => {
    setup({ table: 'T-12' });
    expect(component.tableCode).toBe('T-12');
    expect(component.parseTableCode('bad code!')).toBeNull();
    expect(component.parseTableCode('a'.repeat(33))).toBeNull();
    expect(component.parseTableCode('')).toBeNull();
  });

  it('shows empty cart state', () => {
    setup();
    expect(fixture.nativeElement.querySelector('.cart-empty')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.submit-order').disabled).toBeTrue();
  });

  it('adds products via the + button and shows totals', () => {
    setup();
    const addButtons = fixture.nativeElement.querySelectorAll('.cart-add');
    addButtons[0].click();
    addButtons[0].click();
    addButtons[1].click();
    fixture.detectChanges();
    expect(component.cart.total).toBe(120);
    expect(fixture.nativeElement.querySelector('.cart-total').textContent).toContain('120');
  });

  it('submits the order with ids, quantities, table and language only, then clears the cart', () => {
    setup();
    orderService.create.and.returnValue(of({ id: 9, totalAmount: 100 } as any));
    component.addToCart(products[0]);
    component.addToCart(products[0]);
    component.note = ' no sugar ';
    component.submitOrder();
    expect(orderService.create).toHaveBeenCalledOnceWith({
      tableCode: 'T-12', lang: 'TR', note: 'no sugar', items: [{ productId: 1, quantity: 2 }]
    });
    expect(component.cart.lines.length).toBe(0);
    expect(component.placedOrder?.id).toBe(9);
    expect(component.note).toBe('');
  });

  it('sends the selected language and omits an empty note', () => {
    setup();
    orderService.create.and.returnValue(of({ id: 1 } as any));
    component.currentLang = 'EN';
    component.addToCart(products[1]);
    component.submitOrder();
    const arg = orderService.create.calls.mostRecent().args[0];
    expect(arg.lang).toBe('EN');
    expect('note' in arg).toBeFalse();
  });

  it('keeps the cart and shows the message on 422', () => {
    setup();
    orderService.create.and.returnValue(throwError(() =>
      new HttpErrorResponse({ status: 422, error: { messages: ['Out of stock: Tea'] } })));
    component.addToCart(products[1]);
    component.submitOrder();
    fixture.detectChanges();
    expect(component.cart.lines.length).toBe(1);
    expect(component.isSubmitting).toBeFalse();
    expect(fixture.nativeElement.querySelector('.order-error').textContent).toContain('Out of stock: Tea');
  });

  it('does not submit without a table code and tells the customer', () => {
    setup({});
    component.addToCart(products[0]);
    fixture.detectChanges();
    expect(component.tableCode).toBeNull();
    expect(component.canSubmit).toBeFalse();
    component.submitOrder();
    expect(orderService.create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.table-missing')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.submit-order').disabled).toBeTrue();
  });

  it('does not submit an empty cart', () => {
    setup();
    component.submitOrder();
    expect(orderService.create).not.toHaveBeenCalled();
  });

  it('shows the error state when the menu fails to load', () => {
    menuService = jasmine.createSpyObj<MenuService>('MenuService', ['getBeachMenuList']);
    menuService.getBeachMenuList.and.returnValue(throwError(() => new Error('x')));
    TestBed.configureTestingModule({
      declarations: [BeachMenuComponent],
      imports: [FormsModule],
      providers: [
        { provide: MenuService, useValue: menuService },
        { provide: OrderService, useValue: jasmine.createSpyObj('OrderService', ['create']) },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    });
    spyOn(console, 'error');
    fixture = TestBed.createComponent(BeachMenuComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert-error')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.cart')).toBeNull();
  });
});
