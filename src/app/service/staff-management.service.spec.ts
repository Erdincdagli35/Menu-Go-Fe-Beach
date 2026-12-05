import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { StaffManagementService } from './staff-management.service';

describe('StaffManagementService', () => {
  let service: StaffManagementService;
  let httpMock: HttpTestingController;
  const staffUrl = 'https://menu-go-be-beach-test.up.railway.app/api/admin/staff';
  const authUrl = 'https://menu-go-be-beach-test.up.railway.app/api/auth';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(StaffManagementService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists the global staff list and sends the session cookie', () => {
    service.list().subscribe(result => expect(result).toEqual([]));
    const request = httpMock.expectOne(staffUrl);
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBeTrue();
    request.flush([]);
  });

  it('fetches CSRF before creating a staff member', () => {
    const payload = {
      username: 'bar.team', password: 'AtLeast12Chars!', displayName: 'Bar Team',
      role: 'BAR' as const
    };
    service.create(payload).subscribe();
    const csrf = httpMock.expectOne(authUrl + '/csrf');
    expect(csrf.request.withCredentials).toBeTrue();
    csrf.flush({ token: 'csrf-token' });

    const request = httpMock.expectOne(staffUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-token');
    expect(request.request.withCredentials).toBeTrue();
    expect(request.request.body).toEqual(payload);
    request.flush({ id: 1 });
  });
});
