export type StaffRole = 'MANAGER' | 'WAITER' | 'KITCHEN' | 'BAR';

export interface StaffMember {
  id: number;
  username: string;
  displayName: string;
  active: boolean;
  locationId: null;
  locationName: null;
  role: StaffRole | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffRequest {
  username: string;
  password: string;
  displayName: string;
  role: StaffRole;
}

export interface UpdateStaffRequest {
  displayName: string;
  active: boolean;
}

export const STAFF_ROLES: StaffRole[] = ['MANAGER', 'WAITER', 'KITCHEN', 'BAR'];

export interface AuthProfile {
  authenticated: boolean;
  username: string;
  displayName?: string;
  role: 'ADMIN' | StaffRole;
}