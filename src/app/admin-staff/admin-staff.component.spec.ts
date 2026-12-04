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
      'StaffManagementService', ['currentUser', 'listLocations', 'list', 'create', 'update', 'assignRole', 'deactivate']
    );
    staffService.currentUser.and.returnValue(of({ authenticated: true, username: 'admin', role: 'ADMIN' }));
    staffService.listLocations.and.returnValue(of([]));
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

  it('does not create a staff member without a valid location and required fields', () => {
    component.locationId = null;
    component.createStaff();
    expect(staffService.create).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('lokasyon');
  });

  it('normalizes the username and uses the selected location when creating staff', () => {
    component.locationId = 17;
    component.newStaff = {
      username: '  BAR.Team  ',
      password: 'AtLeast12Chars!',
      displayName: ' Bar Team ',
      locationId: 0,
      role: 'BAR'
    };
    staffService.create.and.returnValue(of({
      id: 3, username: 'bar.team', displayName: 'Bar Team', active: true,
      locationId: 17, locationName: 'Beach', role: 'BAR',
      createdAt: '', updatedAt: ''
    }));

    component.createStaff();

    expect(staffService.create).toHaveBeenCalledWith(jasmine.objectContaining({
      username: 'bar.team', displayName: 'Bar Team', locationId: 17, role: 'BAR'
    }));
    expect(component.formVisible).toBeFalse();
  });
});
