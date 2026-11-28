import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { MenuCreateComponent } from './menu-create.component';
import { MenuService } from '../service/menu-service';

describe('MenuCreateComponent', () => {
  let component: MenuCreateComponent;
  let fixture: ComponentFixture<MenuCreateComponent>;

  beforeEach(async () => {
    const menuService = jasmine.createSpyObj<MenuService>('MenuService', ['create']);

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [MenuCreateComponent],
      providers: [
        { provide: MenuService, useValue: menuService },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenuCreateComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
