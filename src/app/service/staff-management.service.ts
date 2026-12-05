import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';

import { AuthProfile, CreateStaffRequest, StaffMember, StaffRole, UpdateStaffRequest } from '../model/staff-management.model';
import { LocationResolution } from '../model/order';

interface CsrfResponse {
  token: string;
}

@Injectable({ providedIn: 'root' })
export class StaffManagementService {
  private readonly apiURL = 'https://menu-go-be-beach-test.up.railway.app/api';
  private readonly staffURL = `${this.apiURL}/admin/staff`;
  private readonly authURL = `${this.apiURL}/auth`;

  constructor(private http: HttpClient) {}

  currentUser(): Observable<AuthProfile> {
    return this.http.get<AuthProfile>(`${this.authURL}/me`, { withCredentials: true });
  }

  listLocations(): Observable<LocationResolution[]> {
    return this.http.get<LocationResolution[]>(`${this.apiURL}/admin/locations`, { withCredentials: true });
  }

  listUnassigned(): Observable<StaffMember[]> {
    return this.http.get<StaffMember[]>(`${this.staffURL}/unassigned`, { withCredentials: true });
  }

  list(locationId: number): Observable<StaffMember[]> {
    const params = new HttpParams().set('locationId', locationId);
    return this.http.get<StaffMember[]>(this.staffURL, { params, withCredentials: true });
  }

  create(request: CreateStaffRequest): Observable<StaffMember> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.post<StaffMember>(this.staffURL, request, {
        headers, withCredentials: true
      }))
    );
  }

  update(staffId: number, request: UpdateStaffRequest): Observable<StaffMember> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.put<StaffMember>(`${this.staffURL}/${staffId}`, request, {
        headers, withCredentials: true
      }))
    );
  }

  assignRole(staffId: number, locationId: number, role: StaffRole): Observable<StaffMember> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.put<StaffMember>(
        `${this.staffURL}/${staffId}/locations/${locationId}/role`,
        { role },
        { headers, withCredentials: true }
      ))
    );
  }

  deactivate(staffId: number): Observable<void> {
    return this.csrfHeaders().pipe(
      switchMap(headers => this.http.delete<void>(`${this.staffURL}/${staffId}`, {
        headers, withCredentials: true
      }))
    );
  }

  private csrfHeaders(): Observable<HttpHeaders> {
    return this.http.get<CsrfResponse>(`${this.authURL}/csrf`, { withCredentials: true }).pipe(
      switchMap(response => [new HttpHeaders({ 'X-XSRF-TOKEN': response.token })])
    );
  }
}
