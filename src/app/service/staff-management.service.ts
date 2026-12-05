import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap, map } from 'rxjs';
import { AuthProfile, CreateStaffRequest, StaffMember, StaffRole, UpdateStaffRequest } from '../model/staff-management.model';

interface CsrfResponse { token: string; }

@Injectable({ providedIn: 'root' })
export class StaffManagementService {
  private readonly apiURL = 'https://menu-go-be-beach-test.up.railway.app/api';
  private readonly staffURL = `${this.apiURL}/admin/staff`;
  private readonly authURL = `${this.apiURL}/auth`;

  constructor(private http: HttpClient) {}

  currentUser(): Observable<AuthProfile> {
    return this.http.get<AuthProfile>(`${this.authURL}/me`, { withCredentials: true });
  }

  list(): Observable<StaffMember[]> {
    return this.http.get<StaffMember[]>(this.staffURL, { withCredentials: true });
  }

  create(request: CreateStaffRequest): Observable<StaffMember> {
    return this.csrfHeaders().pipe(switchMap(headers =>
      this.http.post<StaffMember>(this.staffURL, request, { headers, withCredentials: true })
    ));
  }

  update(staffId: number, request: UpdateStaffRequest): Observable<StaffMember> {
    return this.csrfHeaders().pipe(switchMap(headers =>
      this.http.put<StaffMember>(`${this.staffURL}/${staffId}`, request, { headers, withCredentials: true })
    ));
  }

  updateRole(staffId: number, role: StaffRole): Observable<StaffMember> {
    return this.csrfHeaders().pipe(switchMap(headers =>
      this.http.put<StaffMember>(`${this.staffURL}/${staffId}/role`, { role }, { headers, withCredentials: true })
    ));
  }

  deactivate(staffId: number): Observable<void> {
    return this.csrfHeaders().pipe(switchMap(headers =>
      this.http.delete<void>(`${this.staffURL}/${staffId}`, { headers, withCredentials: true })
    ));
  }

  private csrfHeaders(): Observable<HttpHeaders> {
    return this.http.get<CsrfResponse>(`${this.authURL}/csrf`, { withCredentials: true }).pipe(
      map(response => new HttpHeaders({ 'X-XSRF-TOKEN': response.token }))
    );
  }
}