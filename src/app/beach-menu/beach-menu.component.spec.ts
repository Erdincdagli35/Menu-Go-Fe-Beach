import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';

import { BeachMenuComponent } from './beach-menu.component';
import { MenuService } from '../service/menu-service';

describe('BeachMenuComponent', () => {
  let component: BeachMenuComponent;
  let fixture: ComponentFixture<BeachMenuComponent>;

  beforeEach(async () => {
    const menuService = jasmine.createSpyObj<MenuService>('MenuService', ['getBeachMenuList']);
    menuService.getBeachMenuList.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      declarations: [BeachMenuComponent],
      providers: [
        { provide: MenuService, useValue: menuService },
        { provide: ActivatedRoute, useValue: {} },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BeachMenuComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
