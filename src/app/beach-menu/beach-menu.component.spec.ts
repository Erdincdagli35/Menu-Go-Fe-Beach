import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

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

  function setup(query: Record<string, string> = { spot: 'opaque-qr' }, resolve$: Observable<any> = of({ id: 4, displayName: 'Şemsiye 01', locationType: 'UMBRELLA' })) {
    menuService = jasmine.createSpyObj<MenuService>('MenuService', ['getBeachMenuList']);
    menuService.getBeachMenuList.and.returnValue(of(products));
    orderService = jasmine.createSpyObj<OrderService>('OrderService', ['create', 'resolveLocation', 'clearCustomerSession']);
    orderService.resolveLocation.and.returnValue(resolve$);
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

  it('submits the order with ids, quantities and language only, then clears the cart', () => {
    setup();
    orderService.create.and.returnValue(of({ id: 9, totalAmount: 100 } as any));
    component.addToCart(products[0]);
    component.addToCart(products[0]);
    component.note = ' no sugar ';
    component.submitOrder();
    expect(orderService.create).toHaveBeenCalledOnceWith({
      lang: 'TR', note: 'no sugar', items: [{ productId: 1, quantity: 2 }]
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

  it('submits without any table query parameter and shows no table warning', () => {
    setup({});
    component.addToCart(products[0]);
    fixture.detectChanges();
    expect(component.canSubmit).toBeFalse();
    expect(fixture.nativeElement.querySelector('.location-missing')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.submit-order').disabled).toBeTrue();
    component.submitOrder();
    expect(orderService.create).not.toHaveBeenCalled();
  });

  describe('umbrella QR context', () => {
    const httpError = (status: number) => throwError(() => new HttpErrorResponse({ status }));

    it('resolves the spot token and shows the umbrella name', () => {
      setup({ spot: 'opaque-qr' });
      expect(orderService.resolveLocation).toHaveBeenCalledOnceWith('opaque-qr');
      expect(component.locationName).toBe('Şemsiye 01');
      expect(fixture.nativeElement.querySelector('.location-ok').textContent).toContain('Şemsiye 01');
      expect(fixture.nativeElement.querySelector('.location-missing')).toBeNull();
    });

    it('ignores non-spot query strings such as the sample ?table=T-12', () => {
      setup({ table: 'T-12', location: '4', locationId: '4' });
      expect(orderService.resolveLocation).not.toHaveBeenCalled();
      expect(component.locationToken).toBe('');
      expect(fixture.nativeElement.querySelector('.location-missing')).toBeTruthy();
    });

    it('sends the resolved QR token with the order and shows the umbrella on success', () => {
      setup({ spot: 'opaque-qr' });
      orderService.create.and.returnValue(of({ id: 9, totalAmount: 50, locationName: 'Şemsiye 01', trackingToken: 't' } as any));
      component.addToCart(products[0]);
      component.submitOrder();
      fixture.detectChanges();
      expect(orderService.create).toHaveBeenCalledOnceWith({
        lang: 'TR', items: [{ productId: 1, quantity: 1 }]
      });
      expect(fixture.nativeElement.querySelector('.order-success').textContent).toContain('Şemsiye 01');
      expect(component.cart.lines.length).toBe(0);
    });

    it('blocks ordering and keeps the menu when the QR is invalid, revoked or inactive (404)', () => {
      setup({ spot: 'revoked' }, httpError(404));
      component.addToCart(products[0]);
      fixture.detectChanges();
      expect(component.locationState).toBe('invalid');
      expect(fixture.nativeElement.querySelector('.location-error').textContent).toContain('geçersiz');
      expect(fixture.nativeElement.textContent).toContain('Coffee');
      expect(component.canSubmit).toBeFalse();
      component.submitOrder();
      expect(orderService.create).not.toHaveBeenCalled();
    });

    it('does not claim the QR is invalid when it cannot be verified (500/offline) and allows retry', () => {
      setup({ spot: 'opaque-qr' }, httpError(500));
      fixture.detectChanges();
      expect(component.locationState).toBe('unverified');
      expect(fixture.nativeElement.querySelector('.location-error').textContent).toContain('oluşturulamadı');
      expect(component.canSubmit).toBeFalse();
      orderService.resolveLocation.and.returnValue(of({ id: 4, displayName: 'Şemsiye 01', locationType: 'UMBRELLA' }));
      fixture.nativeElement.querySelector('.location-error button').click();
      fixture.detectChanges();
      expect(component.locationState).toBe('ok');
      expect(fixture.nativeElement.querySelector('.location-error')).toBeNull();
      component.addToCart(products[0]);
      expect(component.canSubmit).toBeTrue();
    });

    it('rejects an over-long token locally without calling the backend', () => {
      setup({ spot: 'x'.repeat(129) });
      expect(orderService.resolveLocation).not.toHaveBeenCalled();
      expect(component.locationState).toBe('invalid');
    });

    it('shows the QR error and keeps the cart when the order itself returns 404 (QR revoked after scan)', () => {
      setup({ spot: 'opaque-qr' });
      orderService.create.and.returnValue(httpError(404));
      component.addToCart(products[0]);
      component.submitOrder();
      fixture.detectChanges();
      expect(component.locationState).toBe('invalid');
      expect(component.cart.lines.length).toBe(1);
      expect(component.isSubmitting).toBeFalse();
      expect(fixture.nativeElement.querySelector('.location-error')).toBeTruthy();
    });

    it('clears an unauthorized customer session, keeps the cart and allows a fresh session retry', () => {
      setup({ spot: 'opaque-qr' });
      orderService.create.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
      component.addToCart(products[0]);
      component.submitOrder();
      fixture.detectChanges();
      expect(orderService.clearCustomerSession).toHaveBeenCalled();
      expect(component.locationState).toBe('sessionExpired');
      expect(component.cart.lines.length).toBe(1);
      expect(component.isSubmitting).toBeFalse();
      expect(fixture.nativeElement.querySelector('.location-error button')).toBeTruthy();
      component.resolveLocation();
      expect(orderService.resolveLocation).toHaveBeenCalledTimes(2);
    });

    it('does not submit while the QR is still being checked', () => {
      setup({ spot: 'opaque-qr' }, new Observable(() => {}));
      component.addToCart(products[0]);
      expect(component.isResolvingLocation).toBeTrue();
      expect(component.canSubmit).toBeFalse();
    });

    it('shows QR errors in English after switching language', () => {
      setup({ spot: 'revoked' }, httpError(404));
      component.currentLang = 'EN';
      expect(component.locationError).toContain('invalid or inactive');
    });
  });

  it('blocks a note longer than the limit', () => {
    setup();
    component.addToCart(products[0]);
    component.note = 'x'.repeat(501);
    expect(component.canSubmit).toBeFalse();
  });

  it('caps a product at 20 and shows the limit message', () => {
    setup();
    for (let i = 0; i < 20; i++) { component.addToCart(products[0]); }
    component.addToCart(products[0]);
    expect(component.cart.quantityOf(1)).toBe(20);
    expect(component.orderError).toContain('20');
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
