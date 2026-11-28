import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';

import { MenuItem } from '../model/menu';
import { BeachMenuResponse } from '../model/beach-menu-response';
import { BeachMenu } from '../model/beach-menu';

interface CsrfResponse {
  token: string;
}

@Injectable({
  providedIn: 'root'
})
export class MenuService {

  isLoading = false;
  hasError = false;

  private readonly baseURL = 'https://menu-go-be-beach-test.up.railway.app/api/menu';
  private readonly baseBeachURL = 'https://menu-go-be-beach-test.up.railway.app/api/menu';
  private readonly authURL = 'https://menu-go-be-beach-test.up.railway.app/api/auth';

  constructor(private httpClient: HttpClient) { }

  private csrfHeaders(): Observable<HttpHeaders> {
    return this.httpClient.get<CsrfResponse>(`${this.authURL}/csrf`, {
      withCredentials: true
    }).pipe(
      switchMap(response => [new HttpHeaders({ 'X-XSRF-TOKEN': response.token })])
    );
  }

  getMenuList(lang: string): Observable<MenuItem[]> {
    const url = `${this.baseURL}/restaurant?lang=${lang}`;
    return this.httpClient.get<MenuItem[]>(url, { withCredentials: true });
  }

  getBeachMenuList(lang: string): Observable<BeachMenuResponse[]> {
    const url = `${this.baseBeachURL}/beach?lang=${lang}`;
    return this.httpClient.get<BeachMenuResponse[]>(url, { withCredentials: true });
  }

  create(menu: Partial<BeachMenu>): Observable<BeachMenu> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.httpClient.post<BeachMenu>(
        `${this.baseBeachURL}/create`, menu, { headers, withCredentials: true }
      ))
    );
  }

  delete(id: number): Observable<void> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.httpClient.delete<void>(
        `${this.baseBeachURL}/${id}`, { headers, withCredentials: true }
      ))
    );
  }

  getById(id: number): Observable<BeachMenu> {
    return this.httpClient.get<BeachMenu>(
      `${this.baseBeachURL}/${id}`, { withCredentials: true }
    );
  }

  edit(id: number, menu: Partial<BeachMenu>): Observable<BeachMenu> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.httpClient.put<BeachMenu>(
        `${this.baseBeachURL}/${id}`, menu, { headers, withCredentials: true }
      ))
    );
  }
}