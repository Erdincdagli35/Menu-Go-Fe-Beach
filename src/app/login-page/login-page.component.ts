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
          error: () => {
            this.loginLoading = false;
            this.loginError = true;
          }
        });
      },
      error: () => {
        this.loginLoading = false;
        this.loginError = true;
      }
    });
  }

  cancel(): void {
    this.showAdminLogin = false;
    this.router.navigate(['menu/beach']);
  }
}