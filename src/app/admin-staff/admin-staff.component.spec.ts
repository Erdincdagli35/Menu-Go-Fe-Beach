import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { AdminStaffComponent } from './admin-staff.component';
import { StaffManagementService } from '../service/staff-management.service';

describe('AdminStaffComponent', () => {
  let component: AdminStaffComponent;
  let fixture: ComponentFixture<AdminStaffComponent>;
  let staffService: jasmine.SpyObj<StaffManagementService>;

  beforeEach(async () => {
    staffService = jasmine.createSpyObj<StaffManagementService>('StaffManagementService',
      ['currentUser', 'list', 'create', 'update', 'updateRole', 'deactivate']);
    staffService.currentUser.and.returnValue(of({ authenticated: true, username: 'admin', role: 'ADMIN' }));
    staffService.list.and.returnValue(of([]));
    await TestBed.configureTestingModule({
      declarations: [AdminStaffComponent],
      imports: [FormsModule],
      providers: [{ provide: StaffManagementService, useValue: staffService }]
    }).compileComponents();
    fixture = TestBed.createComponent(AdminStaffComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the global staff list without requesting locations', () => {
    expect(staffService.list).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.querySelector('#locationId')).toBeNull();
    expect(fixture.nativeElement.querySelector('#staffCreateLocation')).toBeNull();
  });

  it('requires a role and sends no location field when creating staff', () => {
    component.newStaff = { username: 'bar.team', password: 'bar123', displayName: 'Bar Team', role: 'BAR' };
    staffService.create.and.returnValue(of({
      id: 5, username: 'bar.team', displayName: 'Bar Team', active: true, locationId: null,
      locationName: null, role: 'BAR', createdAt: '', updatedAt: ''
    }));
    component.createStaff();
    expect(staffService.create).toHaveBeenCalledWith({
      username: 'bar.team', password: 'bar123', displayName: 'Bar Team', role: 'BAR'
    });
  });

  it('does not submit a staff record with a missing role', () => {
    component.newStaff = { username: 'waiter.one', password: 'waiter1', displayName: 'Waiter One', role: null as any };
    component.createStaff();
    expect(staffService.create).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('rol');
  });
});