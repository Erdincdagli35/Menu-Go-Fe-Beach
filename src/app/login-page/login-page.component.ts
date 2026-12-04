import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

interface CsrfResponse {
  token: string;
}

interface LoginResponse {
  authenticated: boolean;
  username: string;
  role: string;
}

@Component({
  selector: 'app-login-page',
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.component.css']
})
export class LoginPageComponent implements OnInit {
  username = '';
  password = '';
  loginError = false;
  loginBlocked = false;
  loginMessage = '';
  loginLoading = false;
  showAdminLogin = true;

  private readonly authUrl = 'https://menu-go-be-beach-test.up.railway.app/api/auth';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {}

  login(): void {
    if (this.loginLoading || !this.username.trim() || !this.password) {
      this.loginError = true;
      return;
    }

    this.loginLoading = true;
    this.loginError = false;
    this.loginBlocked = false;
    this.loginMessage = '';

    this.http.get<CsrfResponse>(`${this.authUrl}/csrf`, {
      withCredentials: true
    }).subscribe({
      next: csrf => {
        const headers = new HttpHeaders({
          'X-XSRF-TOKEN': csrf.token
        });

        this.http.post<LoginResponse>(`${this.authUrl}/login`, {
          username: this.username.trim(),
          password: this.password
        }, {
          headers,
          withCredentials: true
        }).subscribe({
          next: response => {
            this.loginLoading = false;
            if (response.authenticated) {
              this.loginError = false;
              this.router.navigate(['admin/product-control']);
            } else {
              this.loginError = true;
            }
          },
          error: (error: HttpErrorResponse) => this.handleLoginFailure(error)
        });
      },
      error: () => {
        this.loginLoading = false;
        this.loginError = true;
        this.loginMessage = 'Giriş servisine şu anda ulaşılamıyor. Lütfen tekrar deneyin.';
      }
    });
  }

  handleLoginFailure(error: HttpErrorResponse): void {
    this.loginLoading = false;
    if (error.status === 429) {
      this.loginBlocked = true;
      const retryAfter = Number(error.headers.get('Retry-After')) || 900;
      const minutes = Math.max(1, Math.ceil(retryAfter / 60));
      this.loginMessage = 'Çok fazla başarısız giriş denemesi yapıldı. Güvenlik nedeniyle ' + minutes + ' dakika sonra tekrar deneyebilirsiniz.';
      this.loginError = false;
      return;
    }
    this.loginError = true;
    this.loginMessage = error.status === 401
      ? 'Kullanıcı adı veya şifre hatalı.'
      : 'Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.';
  }

  cancel(): void {
    this.showAdminLogin = false;
    this.router.navigate(['menu/beach']);
  }
}