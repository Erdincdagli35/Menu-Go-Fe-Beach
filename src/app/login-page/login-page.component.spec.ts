import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';

import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let component: LoginPageComponent;
  let fixture: ComponentFixture<LoginPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule, HttpClientTestingModule],
      declarations: [LoginPageComponent],
      providers: [
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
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

  it('shows the ordinary credential error for HTTP 401', () => {
    component.handleLoginFailure(new HttpErrorResponse({ status: 401 }));
    expect(component.loginError).toBeTrue();
    expect(component.loginBlocked).toBeFalse();
    expect(component.loginMessage).toContain('Kullanıcı adı veya şifre');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
