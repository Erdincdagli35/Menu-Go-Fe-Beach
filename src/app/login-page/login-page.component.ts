import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

interface CsrfResponse { token: string; }
interface LoginResponse {
  authenticated: boolean;
  username: string;
  role: string;
  locationId?: number;
  locationName?: string;
}
interface LocationOption {
  id: number;
  displayName: string;
  locationType: string;
}
type LoginMode = 'ADMIN' | 'STAFF';

@Component({
  selector: 'app-login-page',
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.component.css']
})
export class LoginPageComponent implements OnInit {
  username = '';
  password = '';
  loginMode: LoginMode = 'ADMIN';
  locations: LocationOption[] = [];
  selectedLocationId: number | null = null;
  locationsLoading = false;
  loginError = false;
  loginBlocked = false;
  loginMessage = '';
  loginLoading = false;
  showAdminLogin = true;

  private readonly apiUrl = 'https://menu-go-be-beach-test.up.railway.app/api';
  private readonly authUrl = `${this.apiUrl}/auth`;

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {}

  setLoginMode(mode: LoginMode): void {
    if (this.loginMode === mode) return;
    this.loginMode = mode;
    this.loginError = false;
    this.loginBlocked = false;
    this.loginMessage = '';
    if (mode === 'STAFF' && this.locations.length === 0) this.loadLocations();
  }

  private loadLocations(): void {
    this.locationsLoading = true;
    this.http.get<LocationOption[]>(`${this.apiUrl}/public/locations`).subscribe({
      next: locations => {
        this.locations = locations;
        this.locationsLoading = false;
        if (locations.length === 1) this.selectedLocationId = locations[0].id;
      },
      error: () => {
        this.locationsLoading = false;
        this.loginError = true;
        this.loginMessage = 'Lokasyon listesi alınamadı. Lütfen tekrar deneyin.';
      }
    });
  }

  login(): void {
    if (this.loginLoading || !this.username.trim() || !this.password
        || (this.loginMode === 'STAFF' && !this.selectedLocationId)) {
      this.loginError = true;
      this.loginMessage = this.loginMode === 'STAFF' && !this.selectedLocationId
        ? 'Lütfen çalıştığınız lokasyonu seçin.' : 'Kullanıcı adı ve şifre gereklidir.';
      return;
    }

    this.loginLoading = true;
    this.loginError = false;
    this.loginBlocked = false;
    this.loginMessage = '';

    this.http.get<CsrfResponse>(`${this.authUrl}/csrf`, { withCredentials: true }).subscribe({
      next: csrf => {
        const headers = new HttpHeaders({ 'X-XSRF-TOKEN': csrf.token });
        const isStaff = this.loginMode === 'STAFF';
        const endpoint = isStaff ? `${this.authUrl}/staff/login` : `${this.authUrl}/login`;
        const payload = isStaff
          ? { username: this.username.trim(), password: this.password, locationId: this.selectedLocationId }
          : { username: this.username.trim(), password: this.password };

        this.http.post<LoginResponse>(endpoint, payload, { headers, withCredentials: true }).subscribe({
          next: response => {
            this.loginLoading = false;
            if (response.authenticated) {
              this.loginError = false;
              this.password = '';
              this.router.navigate([isStaff ? 'admin/orders' : 'admin/product-control']);
            } else {
              this.loginError = true;
              this.loginMessage = 'Giriş doğrulanamadı. Lütfen tekrar deneyin.';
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
      : error.status === 400
        ? 'Kullanıcı adı, şifre ve lokasyon bilgilerini kontrol edin.'
        : 'Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.';
  }

  cancel(): void {
    this.showAdminLogin = false;
    this.router.navigate(['menu/beach']);
  }
}
