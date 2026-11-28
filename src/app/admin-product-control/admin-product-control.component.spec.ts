import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminProductControlComponent } from './admin-product-control.component';
import { MenuService } from '../service/menu-service';
import { BeachCategory } from '../model/beach-category';
import { BeachMenuResponse } from '../model/beach-menu-response';

describe('AdminProductControlComponent', () => {
  let component: AdminProductControlComponent;
  let fixture: ComponentFixture<AdminProductControlComponent>;
  let menuService: jasmine.SpyObj<MenuService>;
  let router: jasmine.SpyObj<Router>;

  const menuItems: BeachMenuResponse[] = [{
    id: 7, name: 'Test Coffee', description: 'Espresso',
    price: 85, category: BeachCategory.HotDrinks
  }];

  beforeEach(async () => {
    menuService = jasmine.createSpyObj<MenuService>('MenuService', ['getBeachMenuList', 'delete']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve(true));
    menuService.getBeachMenuList.and.returnValue(of(menuItems));
    menuService.delete.and.returnValue(of(void 0));

    await TestBed.configureTestingModule({
      declarations: [AdminProductControlComponent],
      providers: [
        { provide: MenuService, useValue: menuService },
        { provide: ActivatedRoute, useValue: {} },
        { provide: Router, useValue: router }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminProductControlComponent);
    component = fixture.componentInstance;
  });

  it('loads the admin menu and clears the loading state', () => {
    component.ngOnInit();
    expect(menuService.getBeachMenuList).toHaveBeenCalledWith('TR');
    expect(component.items).toEqual(menuItems);
    expect(component.isLoading).toBeFalse();
    expect(component.hasError).toBeFalse();
  });

  it('shows an error state when the menu request fails', () => {
    menuService.getBeachMenuList.and.returnValue(throwError(() => new Error('network')));
    component.loadItems();
    expect(component.items).toEqual([]);
    expect(component.isLoading).toBeFalse();
    expect(component.hasError).toBeTrue();
  });

  it('navigates to the create screen', () => {
    component.addItem();
    expect(router.navigate).toHaveBeenCalledWith(['menu/create']);
  });

  it('navigates to the edit screen with the selected item id', () => {
    component.editItem(7);
    expect(router.navigate).toHaveBeenCalledWith(['menu/edit', 7]);
  });

  it('deletes the selected item after confirmation', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    component.items = [...menuItems];
    component.deleteItem(7);
    expect(menuService.delete).toHaveBeenCalledWith(7);
    expect(component.items).toEqual([]);
  });

  it('does not delete an item when confirmation is declined', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.items = [...menuItems];
    component.deleteItem(7);
    expect(menuService.delete).not.toHaveBeenCalled();
    expect(component.items).toEqual(menuItems);
  });

  it('keeps the item when the delete request fails', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(window, 'alert');
    menuService.delete.and.returnValue(throwError(() => new Error('delete failed')));
    component.items = [...menuItems];
    component.deleteItem(7);
    expect(component.items).toEqual(menuItems);
    expect(window.alert).toHaveBeenCalled();
  });
});
