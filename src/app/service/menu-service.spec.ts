import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { MenuService } from './menu-service';
import { BeachCategory } from '../model/beach-category';

describe('MenuService', () => {
  let service: MenuService;
  let httpMock: HttpTestingController;
  const api = 'https://menu-go-be-beach-test.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(MenuService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads the beach menu for the requested language', () => {
    const response = [{ id: 1, name: 'Coffee', description: 'Hot', price: 50, category: BeachCategory.HotDrinks }];
    service.getBeachMenuList('EN').subscribe(items => expect(items).toEqual(response));
    const request = httpMock.expectOne(`${api}/menu/beach?lang=EN`);
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBeTrue();
    request.flush(response);
  });

  it('loads a menu item by id with session credentials', () => {
    const response = { id: 4, name: 'Tea', description: 'Black tea', price: 35,
      beachCategory: BeachCategory.HotDrinks, translations: [] };
    service.getById(4).subscribe(item => expect(item).toEqual(response));
    const request = httpMock.expectOne(`${api}/menu/4`);
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBeTrue();
    request.flush(response);
  });

  it('creates an item only after obtaining a CSRF token', () => {
    const payload = { name: 'Coffee', description: 'Espresso', price: 90,
      beachCategory: BeachCategory.HotDrinks, translations: [] } as any;
    service.create(payload).subscribe();
    const csrf = httpMock.expectOne(`${api}/auth/csrf`);
    expect(csrf.request.method).toBe('GET');
    expect(csrf.request.withCredentials).toBeTrue();
    csrf.flush({ token: 'csrf-test-token' });
    const create = httpMock.expectOne(`${api}/menu/create`);
    expect(create.request.method).toBe('POST');
    expect(create.request.withCredentials).toBeTrue();
    expect(create.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-test-token');
    create.flush({ ...payload, id: 12 });
  });

  it('deletes an item with the session and CSRF header', () => {
    service.delete(12).subscribe();
    const csrf = httpMock.expectOne(`${api}/auth/csrf`);
    csrf.flush({ token: 'csrf-delete-token' });
    const request = httpMock.expectOne(`${api}/menu/12`);
    expect(request.request.method).toBe('DELETE');
    expect(request.request.withCredentials).toBeTrue();
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-delete-token');
    request.flush(null);
  });

  it('updates an item with the session and CSRF header', () => {
    const payload = { name: 'Updated coffee', price: 95 } as any;
    service.edit(12, payload).subscribe();
    const csrf = httpMock.expectOne(`${api}/auth/csrf`);
    csrf.flush({ token: 'csrf-update-token' });
    const request = httpMock.expectOne(`${api}/menu/12`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBeTrue();
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-update-token');
    request.flush({ ...payload, id: 12 });
  });
});
