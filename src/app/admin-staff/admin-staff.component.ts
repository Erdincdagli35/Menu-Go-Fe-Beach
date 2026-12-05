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
  unassignedStaff: StaffMember[] = [];
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  formVisible = false;

  newStaff: CreateStaffRequest = {
    username: '',
    password: '',
    displayName: '',
    locationId: undefined,
    role: undefined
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
          this.loadUnassigned();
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
        this.loadUnassigned();
      },
      error: err => { this.locationsLoading = false; this.errorMessage = this.describeError(err); }
    });
  }

  loadUnassigned(): void {
    if (!this.isAdmin && !this.isManager) return;
    this.staffService.listUnassigned().subscribe({
      next: staff => {
        this.unassignedStaff = staff;
        staff.forEach(member => this.selectedRoles[member.id] = 'WAITER');
      },
      error: err => this.errorMessage = this.describeError(err)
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
          if (member.role) this.selectedRoles[member.id] = member.role;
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
      locationId: undefined,
      role: undefined
    };
  }

  createStaff(): void {
    if (this.saving || !this.newStaff.username.trim()
      || !this.newStaff.displayName.trim() || this.newStaff.password.length < 6) {
      this.errorMessage = 'Kullanıcı adı, görünen ad ve en az 6 karakterli şifre gereklidir.';
      return;
    }
    const hasLocation = this.newStaff.locationId !== undefined && this.newStaff.locationId !== null;
    const hasRole = !!this.newStaff.role;
    if (hasLocation !== hasRole) {
      this.errorMessage = 'Doğrudan atama için hem lokasyon hem rol seçin; atamayı sonraya bırakacaksanız ikisini de boş bırakın.';
      return;
    }
    const request: CreateStaffRequest = {
      username: this.newStaff.username.trim().toLowerCase(),
      password: this.newStaff.password,
      displayName: this.newStaff.displayName.trim(),
      ...(hasLocation && hasRole ? {
        locationId: this.newStaff.locationId!,
        role: this.newStaff.role!
      } : {})
    };
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.staffService.create(request).subscribe({
      next: () => {
        this.saving = false;
        this.formVisible = false;
        this.newStaff.password = '';
        this.loadUnassigned();
        if (request.locationId && request.locationId === this.locationId) this.loadStaff();
        this.successMessage = request.locationId
          ? 'Personel hesabı oluşturuldu ve seçilen lokasyon/role atandı.'
          : 'Personel hesabı oluşturuldu. Giriş yapabilmesi için lokasyon ve rol atayın.';
      },
      error: err => {
        this.saving = false;
        this.errorMessage = this.describeError(err);
      }
    });
  }

  assignUnassigned(member: StaffMember): void {
    if (!this.locationId) {
      this.errorMessage = 'Atama yapmak için önce lokasyon seçin.';
      return;
    }
    const role = this.selectedRoles[member.id] || 'WAITER';
    this.staffService.assignRole(member.id, this.locationId, role).subscribe({
      next: () => {
        this.unassignedStaff = this.unassignedStaff.filter(item => item.id !== member.id);
        this.loadStaff();
        this.successMessage = member.displayName + ' personeli lokasyona atandı.';
      },
      error: err => this.errorMessage = this.describeError(err)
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
    if (!role || !member.locationId || role === member.role) { return; }
    this.staffService.assignRole(member.id, member.locationId, role).subscribe({
      next: updated => {
        this.replaceMember(updated);
        this.successMessage = 'Lokasyon rolü güncellendi.';
      },
      error: err => {
        if (member.role) this.selectedRoles[member.id] = member.role;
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
    if (updated.role) this.selectedRoles[updated.id] = updated.role;
  }

  private describeError(err: any): string {
    if (err?.status === 0) { return 'Sunucuya ulaşılamadı.'; }
    if (err?.status === 401 || err?.status === 403) { return 'Bu işlem için yetkiniz yok veya oturumunuz sona erdi.'; }
    if (err?.status === 409) { return 'İşlem mevcut kayıtlarla çakışıyor. Kullanıcı adı veya lokasyon/rol bilgisini kontrol edin.'; }
    if (err?.status === 400) {
      const detail = err?.error?.message || err?.error?.detail;
      return typeof detail === 'string' && detail.trim()
        ? detail
        : 'Girilen bilgiler geçersiz. Kullanıcı adı, şifre, lokasyon ve rol alanlarını kontrol edin.';
    }
    if (err?.status === 404) { return 'Personel veya lokasyon bulunamadı.'; }
    return 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
  }
}
