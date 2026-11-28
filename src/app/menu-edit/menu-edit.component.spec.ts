import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';

import { MenuEditComponent } from './menu-edit.component';
import { MenuService } from '../service/menu-service';

describe('MenuEditComponent', () => {
  let component: MenuEditComponent;
  let fixture: ComponentFixture<MenuEditComponent>;

  beforeEach(async () => {
    const menuService = jasmine.createSpyObj<MenuService>('MenuService', ['getById', 'edit']);
    menuService.getById.and.returnValue(of({
      id: 1, price: 50, beachCategory: 'HotDrinks',
      translations: [{ id: 1, lang: 'TR', name: 'Kahve', description: 'Sıcak' }]
    } as any));

    await TestBed.configureTestingModule({
      imports: [MenuEditComponent],
      providers: [
        FormBuilder,
        { provide: MenuService, useValue: menuService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenuEditComponent);
    component = fixture.componentInstance;
  });

  it('creates the standalone edit component', () => {
    expect(component).toBeTruthy();
  });
});
