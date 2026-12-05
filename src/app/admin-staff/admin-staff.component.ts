import { Component, OnInit } from '@angular/core';
import { AuthProfile, CreateStaffRequest, STAFF_ROLES, StaffMember, StaffRole } from '../model/staff-management.model';
import { StaffManagementService } from '../service/staff-management.service';

@Component({
  selector: 'app-admin-staff',
  templateUrl: './admin-staff.component.html',
  styleUrls: ['./admin-staff.component.css']
})
export class AdminStaffComponent implements OnInit {
  currentUser: AuthProfile | null = null;
  staff: StaffMember[] = [];
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  formVisible = false;
  editingNames: Record<number, string> = {};
  selectedRoles: Record<number, StaffRole | ''> = {};

  get roles(): StaffRole[] {
    return this.isManager ? STAFF_ROLES.filter(role => role !== 'MANAGER') : STAFF_ROLES;
  }
  get isAdmin(): boolean { return this.currentUser?.role === 'ADMIN'; }
  get isManager(): boolean { return this.currentUser?.role === 'MANAGER'; }

  newStaff: Omit<CreateStaffRequest, 'role'> & { role: StaffRole | '' } = { username: '', password: '', displayName: '', role: '' };

  constructor(private staffService: StaffManagementService) {}

  ngOnInit(): void { this.loadCurrentUser(); }

  loadCurrentUser(): void {
    this.staffService.currentUser().subscribe({
      next: profile => {
        this.currentUser = profile;
        if (profile.role === 'ADMIN' || profile.role === 'MANAGER') this.loadStaff();
        else this.errorMessage = 'Bu ekran için yönetici yetkisi gereklidir.';
      },
      error: err => this.errorMessage = this.describeError(err)
    });
  }

  loadStaff(): void {
    this.loading = true;
    this.errorMessage = '';
    this.staffService.list().subscribe({
      next: staff => {
        this.staff = staff;
        staff.forEach(member => {
          this.editingNames[member.id] = member.displayName;
          this.selectedRoles[member.id] = member.role || '';
        });
        this.loading = false;
      },
      error: err => { this.loading = false; this.errorMessage = this.describeError(err); }
    });
  }

  openCreateForm(): void {
    this.formVisible = true;
    this.newStaff = { username: '', password: '', displayName: '', role: '' };
  }

  createStaff(): void {
    if (this.saving || !this.newStaff.username.trim() || !this.newStaff.displayName.trim()
        || this.newStaff.password.length < 6 || !this.newStaff.role) {
      this.errorMessage = 'Kullanıcı adı, görünen ad, rol ve en az 6 karakterli şifre gereklidir.';
      return;
    }
    const request: CreateStaffRequest = {
      username: this.newStaff.username.trim().toLowerCase(),
      password: this.newStaff.password,
      displayName: this.newStaff.displayName.trim(),
      role: this.newStaff.role
    };
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.staffService.create(request).subscribe({
      next: member => {
        this.saving = false;
        this.formVisible = false;
        this.newStaff.password = '';
        this.successMessage = member.displayName + ' personeli oluşturuldu.';
        this.loadStaff();
      },
      error: err => { this.saving = false; this.errorMessage = this.describeError(err); }
    });
  }

  saveDisplayName(member: StaffMember): void {
    const displayName = (this.editingNames[member.id] || '').trim();
    if (!displayName || displayName === member.displayName) return;
    this.staffService.update(member.id, { displayName, active: member.active }).subscribe({
      next: updated => { this.replaceMember(updated); this.successMessage = 'Personel bilgisi güncellendi.'; },
      error: err => this.errorMessage = this.describeError(err)
    });
  }

  changeRole(member: StaffMember): void {
    const role = this.selectedRoles[member.id];
    if (!role || role === member.role) return;
    this.staffService.updateRole(member.id, role).subscribe({
      next: updated => { this.replaceMember(updated); this.successMessage = 'Personel rolü güncellendi.'; },
      error: err => { this.selectedRoles[member.id] = member.role || ''; this.errorMessage = this.describeError(err); }
    });
  }

  deactivate(member: StaffMember): void {
    if (!member.active || !confirm(member.displayName + ' personelini pasife almak istiyor musunuz?')) return;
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
    this.selectedRoles[updated.id] = updated.role || '';
  }

  private describeError(err: any): string {
    if (err?.status === 0) return 'Sunucuya ulaşılamadı.';
    if (err?.status === 401 || err?.status === 403) return 'Bu işlem için yetkiniz yok veya oturumunuz sona erdi.';
    if (err?.status === 409) return 'Kullanıcı adı zaten kullanımda.';
    if (err?.status === 400) {
      const detail = err?.error?.message || err?.error?.detail;
      return typeof detail === 'string' && detail.trim() ? detail : 'Girilen bilgileri kontrol edin.';
    }
    if (err?.status === 404) return 'Personel bulunamadı.';
    return 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
  }
}