import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';

import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let component: LoginPageComponent;
  let fixture: ComponentFixture<LoginPageComponent>;
  let httpMock: HttpTestingController;
  let router: jasmine.SpyObj<Router>;
  const api = 'https://menu-go-be-beach-test.up.railway.app/api';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule, HttpClientTestingModule],
      declarations: [LoginPageComponent],
      providers: [
        { provide: Router, useValue: (router = jasmine.createSpyObj<Router>('Router', ['navigate'])) }
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('logs staff in with credentials only and lets the server resolve the assigned location', () => {
    component.setLoginMode('STAFF');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#staff-location')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Çalışma Lokasyonu');

    component.username = 'barista.7';
    component.password = 'AtLeast12Chars!';
    component.login();

    const csrf = httpMock.expectOne(`${api}/auth/csrf`);
    csrf.flush({ token: 'csrf-token' });
    const login = httpMock.expectOne(`${api}/auth/staff/login`);
    expect(login.request.method).toBe('POST');
    expect(login.request.body).toEqual({ username: 'barista.7', password: 'AtLeast12Chars!' });
    expect(login.request.body.locationId).toBeUndefined();
    expect(login.request.withCredentials).toBeTrue();
    login.flush({
      authenticated: true, username: 'barista.7', role: 'BAR',
      locationId: 7, locationName: 'Şemsiye 07'
    });
    expect(router.navigate).toHaveBeenCalledWith(['admin/orders']);
    expect(component.password).toBe('');
  });

  it('does not request the public location list when staff login mode is selected', () => {
    component.setLoginMode('STAFF');
    httpMock.expectNone(`${api}/public/locations`);
  });

  it('shows a dedicated message and blocks retry after HTTP 429', () => {
    component.loginLoading = true;
    component.handleLoginFailure(new HttpErrorResponse({
      status: 429,
      headers: new HttpHeaders({ 'Retry-After': '900' })
    }));
    expect(component.loginBlocked).toBeTrue();
    expect(component.loginLoading).toBeFalse();
    expect(component.loginMessage).toContain('15 dakika');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.field-notice')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.login-btn').disabled).toBeTrue();
  });

  it('shows a manager-assignment hint for staff login HTTP 401', () => {
    component.setLoginMode('STAFF');
    component.handleLoginFailure(new HttpErrorResponse({ status: 401 }));
    expect(component.loginError).toBeTrue();
    expect(component.loginBlocked).toBeFalse();
    expect(component.loginMessage).toContain('Yöneticinizle iletişime geçin');
  });

  it('shows the ordinary credential error for admin login HTTP 401', () => {
    component.handleLoginFailure(new HttpErrorResponse({ status: 401 }));
    expect(component.loginError).toBeTrue();
    expect(component.loginBlocked).toBeFalse();
    expect(component.loginMessage).toContain('Kullanıcı adı veya şifre');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
