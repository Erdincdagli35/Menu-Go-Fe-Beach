import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';

import { MenuDeleteComponent } from './menu-delete.component';

describe('MenuDeleteComponent', () => {
  let component: MenuDeleteComponent;
  let fixture: ComponentFixture<MenuDeleteComponent>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      declarations: [MenuDeleteComponent],
      providers: [
        { provide: ActivatedRoute, useValue: {} },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenuDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and navigate back to admin product control', () => {
    expect(component).toBeTruthy();
    expect(router.navigate).toHaveBeenCalledWith(['admin/product-control']);
  });
});
