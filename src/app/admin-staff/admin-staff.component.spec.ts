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
    staffService = jasmine.createSpyObj<StaffManagementService>(
      'StaffManagementService', ['currentUser', 'listLocations', 'list', 'listUnassigned', 'create', 'update', 'assignRole', 'deactivate']
    );
    staffService.currentUser.and.returnValue(of({ authenticated: true, username: 'admin', role: 'ADMIN' }));
    staffService.listLocations.and.returnValue(of([]));
    staffService.list.and.returnValue(of([]));
    staffService.listUnassigned.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      declarations: [AdminStaffComponent],
      imports: [FormsModule],
      providers: [{ provide: StaffManagementService, useValue: staffService }]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminStaffComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates the staff management screen', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Personel Yönetimi');
  });

  it('loads staff for the selected location', () => {
    component.locationId = 17;
    component.loadStaff();
    expect(staffService.list).toHaveBeenCalledWith(17);
    expect(component.staff).toEqual([]);
  });

  it('creates an unassigned staff account without location or role', () => {
    component.locationId = null;
    component.newStaff = {
      username: '  BAR.Team  ',
      password: 'bar123',
      displayName: ' Bar Team '
    };
    staffService.create.and.returnValue(of({
      id: 3, username: 'bar.team', displayName: 'Bar Team', active: true,
      locationId: null, locationName: null, role: null,
      createdAt: '', updatedAt: ''
    }));

    component.createStaff();

    expect(staffService.create).toHaveBeenCalledWith({
      username: 'bar.team', password: 'bar123', displayName: 'Bar Team'
    });
    expect(component.formVisible).toBeFalse();
  });
  it('creates and assigns staff immediately when both location and role are selected', () => {
    component.newStaff = {
      username: '  kitchen.one ',
      password: 'kitchen1',
      displayName: ' Kitchen One ',
      locationId: 17,
      role: 'KITCHEN'
    };
    staffService.create.and.returnValue(of({
      id: 4, username: 'kitchen.one', displayName: 'Kitchen One', active: true,
      locationId: 17, locationName: 'Test Location', role: 'KITCHEN',
      createdAt: '', updatedAt: ''
    }));

    component.createStaff();

    expect(staffService.create).toHaveBeenCalledWith({
      username: 'kitchen.one', password: 'kitchen1', displayName: 'Kitchen One',
      locationId: 17, role: 'KITCHEN'
    });
  });

  it('rejects partial location and role selection with a clear validation message', () => {
    component.newStaff = {
      username: 'waiter.one', password: 'waiter1', displayName: 'Waiter One',
      locationId: 17
    };

    component.createStaff();

    expect(staffService.create).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('hem lokasyon hem rol');
  });

});
