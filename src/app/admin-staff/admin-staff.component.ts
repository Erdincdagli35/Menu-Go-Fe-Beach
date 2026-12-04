import { Component, OnInit } from '@angular/core';
import { AuthProfile, CreateStaffRequest, STAFF_ROLES, StaffMember, StaffRole } from '../model/staff-management.model';
import { LocationResolution } from '../model/order';
import { StaffManagementService } from '../service/staff-management.service';

@Component({
  selector: 'app-admin-staff',
  templateUrl: './admin-staff.component.html',
  styleUrls: ['./admin-staff.component.css']
})
export class AdminStaffComponent implements OnInit {
  currentUser: AuthProfile | null = null;

  get roles(): StaffRole[] {
    return this.isManager ? STAFF_ROLES.filter(role => role !== 'MANAGER') : STAFF_ROLES;
  }

  get isAdmin(): boolean { return this.currentUser?.role === 'ADMIN'; }
  get isManager(): boolean { return this.currentUser?.role === 'MANAGER'; }
  locations: LocationResolution[] = [];
  locationId: number | null = null;
  locationsLoading = false;
  staff: StaffMember[] = [];
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  formVisible = false;

  newStaff: CreateStaffRequest = {
    username: '',
    password: '',
    displayName: '',
    locationId: 0,
    role: 'WAITER'
  };

  editingNames: Record<number, string> = {};
  selectedRoles: Record<number, StaffRole> = {};

  constructor(private staffService: StaffManagementService) {}

  ngOnInit(): void { this.loadCurrentUser(); }

  loadCurrentUser(): void {
    this.staffService.currentUser().subscribe({
      next: profile => {
        this.currentUser = profile;
        if (profile.role === 'MANAGER' && profile.locationId && profile.locationName) {
          this.locations = [{
            id: profile.locationId,
            displayName: profile.locationName,
            locationType: 'UMBRELLA'
          } as LocationResolution];
          this.locationId = profile.locationId;
          this.loadStaff();
        } else if (profile.role === 'ADMIN') {
          this.loadLocations();
        } else {
          this.errorMessage = 'Bu ekran için yetkili bir yönetici veya lokasyon yöneticisi oturumu gerekli.';
        }
      },
      error: err => this.errorMessage = this.describeError(err)
    });
  }

  loadLocations(): void {
    this.locationsLoading = true;
    this.staffService.listLocations().subscribe({
      next: locations => {
        this.locations = locations;
        this.locationsLoading = false;
        if (!this.locationId && locations.length) this.locationId = locations[0].id;
        if (this.locationId) this.loadStaff();
      },
      error: err => { this.locationsLoading = false; this.errorMessage = this.describeError(err); }
    });
  }

  onLocationChange(value: string): void {
    const id = Number(value);
    this.locationId = Number.isInteger(id) && id > 0 ? id : null;
    this.staff = [];
    if (this.locationId) this.loadStaff();
  }

  loadStaff(): void {
    if (!this.locationId || !Number.isInteger(this.locationId) || this.locationId <= 0) {
      this.errorMessage = 'Geçerli bir lokasyon ID girin.';
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.staffService.list(this.locationId).subscribe({
      next: staff => {
        this.staff = staff;
        this.staff.forEach(member => {
          this.editingNames[member.id] = member.displayName;
          this.selectedRoles[member.id] = member.role;
        });
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.staff = [];
        this.errorMessage = this.describeError(err);
      }
    });
  }

  openCreateForm(): void {
    this.formVisible = true;
    this.newStaff = {
      username: '',
      password: '',
      displayName: '',
      locationId: this.locationId || 0,
      role: 'WAITER'
    };
  }

  createStaff(): void {
    if (this.saving || !this.locationId || !this.newStaff.username.trim()
      || !this.newStaff.displayName.trim() || this.newStaff.password.length < 12) {
      this.errorMessage = 'Kullanıcı adı, görünen ad, en az 12 karakterli şifre ve lokasyon gereklidir.';
      return;
    }
    const request: CreateStaffRequest = {
      username: this.newStaff.username.trim().toLowerCase(),
      password: this.newStaff.password,
      displayName: this.newStaff.displayName.trim(),
      locationId: this.locationId,
      role: this.newStaff.role
    };
    this.saving = true;
    this.errorMessage = '';
    this.staffService.create(request).subscribe({
      next: () => {
        this.saving = false;
        this.formVisible = false;
        this.newStaff.password = '';
        this.loadStaff();
        this.successMessage = 'Personel oluşturuldu.';
      },
      error: err => {
        this.saving = false;
        this.errorMessage = this.describeError(err);
      }
    });
  }

  saveDisplayName(member: StaffMember): void {
    const displayName = (this.editingNames[member.id] || '').trim();
    if (!displayName || displayName === member.displayName) { return; }
    this.staffService.update(member.id, { displayName, active: member.active }).subscribe({
      next: updated => {
        this.replaceMember(updated);
        this.successMessage = 'Personel bilgisi güncellendi.';
      },
      error: err => this.errorMessage = this.describeError(err)
    });
  }

  changeRole(member: StaffMember): void {
    const role = this.selectedRoles[member.id];
    if (!role || role === member.role) { return; }
    this.staffService.assignRole(member.id, member.locationId, role).subscribe({
      next: updated => {
        this.replaceMember(updated);
        this.successMessage = 'Lokasyon rolü güncellendi.';
      },
      error: err => {
        this.selectedRoles[member.id] = member.role;
        this.errorMessage = this.describeError(err);
      }
    });
  }

  deactivate(member: StaffMember): void {
    if (!member.active || !confirm(member.displayName + ' personelini pasife almak istiyor musunuz?')) { return; }
    this.staffService.deactivate(member.id).subscribe({
      next: () => {
        this.staff = this.staff.map(item => item.id === member.id ? { ...item, active: false } : item);
        this.successMessage = 'Personel pasife alındı.';
      },
      error: err => this.errorMessage = this.describeError(err)
    });
  }

  private replaceMember(updated: StaffMember): void {
    this.staff = this.staff.map(member => member.id === updated.id ? updated : member);
    this.editingNames[updated.id] = updated.displayName;
    this.selectedRoles[updated.id] = updated.role;
  }

  private describeError(err: any): string {
    if (err?.status === 0) { return 'Sunucuya ulaşılamadı.'; }
    if (err?.status === 401 || err?.status === 403) { return 'Bu işlem için yetkiniz yok veya oturumunuz sona erdi.'; }
    if (err?.status === 409) { return 'İşlem mevcut kayıtlarla çakışıyor. Kullanıcı adı veya lokasyon/rol bilgisini kontrol edin.'; }
    if (err?.status === 400) { return 'Girilen bilgiler geçersiz. Alanları kontrol edin.'; }
    if (err?.status === 404) { return 'Personel veya lokasyon bulunamadı.'; }
    return 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
  }
}
