// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { AdminRolePermissionSearchComponent } from './admin-role-permission-search.component';
import { DialogService } from '../../../services/dialog/dialog.service';
import { PermissionService } from '../../../generated/player-api/api/permission.service';
import { RoleService } from '../../../generated/player-api/api/role.service';
import { MatSort } from '@angular/material/sort';
import { of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { Permission, Role } from '../../../generated/player-api';

describe('AdminRolePermissionSearchComponent', () => {
  let component: AdminRolePermissionSearchComponent;
  let fixture: ComponentFixture<AdminRolePermissionSearchComponent>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockPermissionService: jasmine.SpyObj<PermissionService>;
  let mockRoleService: jasmine.SpyObj<RoleService>;

  const mockPermissions: Permission[] = [
    {
      id: 'perm-1',
      name: 'ViewViews',
      description: 'View views permission',
    } as Permission,
    {
      id: 'perm-2',
      name: 'ManageViews',
      description: 'Manage views permission',
    } as Permission,
  ];

  const mockRoles: Role[] = [
    {
      id: 'role-1',
      name: 'Administrator',
      permissions: [mockPermissions[0]],
    } as Role,
    {
      id: 'role-2',
      name: 'Editor',
      permissions: [],
    } as Role,
  ];

  beforeEach(waitForAsync(() => {
    mockDialogService = jasmine.createSpyObj('DialogService', [
      'createPermission',
      'createRole',
      'selectRolePermissions',
      'confirm',
    ]);
    mockDialogService.createPermission.and.returnValue(
      of({ permission: { key: '' } }) as any
    );
    mockDialogService.createRole.and.returnValue(of({ name: '', value: '' }) as any);
    mockDialogService.selectRolePermissions.and.returnValue(of(null) as any);
    mockDialogService.confirm.and.returnValue(of(false) as any);

    mockPermissionService = jasmine.createSpyObj('PermissionService', [
      'getPermissions',
      'createPermission',
      'updatePermission',
      'deletePermission',
    ]);
    mockPermissionService.getPermissions.and.returnValue(of(mockPermissions) as any);
    mockPermissionService.createPermission.and.returnValue(
      of(mockPermissions[0]) as any
    );
    mockPermissionService.updatePermission.and.returnValue(
      of(mockPermissions[0]) as any
    );
    mockPermissionService.deletePermission.and.returnValue(of(null) as any);

    mockRoleService = jasmine.createSpyObj('RoleService', [
      'getRoles',
      'createRole',
      'updateRole',
      'deleteRole',
    ]);
    mockRoleService.getRoles.and.returnValue(of(mockRoles) as any);
    mockRoleService.createRole.and.returnValue(of(mockRoles[0]) as any);
    mockRoleService.updateRole.and.returnValue(of(mockRoles[0]) as any);
    mockRoleService.deleteRole.and.returnValue(of(null) as any);

    TestBed.configureTestingModule({
      declarations: [AdminRolePermissionSearchComponent],
      providers: [
        { provide: DialogService, useValue: mockDialogService },
        { provide: PermissionService, useValue: mockPermissionService },
        { provide: RoleService, useValue: mockRoleService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(AdminRolePermissionSearchComponent);
    component = fixture.componentInstance;
    component.sortRoles = new MatSort();
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should load permissions on initialization', () => {
      fixture.detectChanges();

      expect(mockPermissionService.getPermissions).toHaveBeenCalled();
    });

    it('should load roles on initialization', () => {
      fixture.detectChanges();

      expect(mockRoleService.getRoles).toHaveBeenCalled();
    });

    it('should initialize permission data source', (done) => {
      fixture.detectChanges();

      setTimeout(() => {
        expect(component.permissionDataSource.data).toEqual(mockPermissions);
        done();
      }, 100);
    });

    it('should initialize role data source', (done) => {
      fixture.detectChanges();

      setTimeout(() => {
        expect(component.roleDataSource.data).toEqual(mockRoles);
        done();
      }, 100);
    });

    it('should initialize filter strings as empty', () => {
      fixture.detectChanges();

      expect(component.filterPermissionString).toBe('');
      expect(component.filterRoleString).toBe('');
    });

    it('should initialize selected form control with 0', () => {
      fixture.detectChanges();

      expect(component.selected.value).toBe(0);
    });

    it('should define permission columns', () => {
      fixture.detectChanges();

      expect(component.permissionColumns).toEqual(['key', 'value', 'description', 'id']);
    });

    it('should define role columns', () => {
      fixture.detectChanges();

      expect(component.roleColumns).toEqual(['name', 'permissions', 'id']);
    });
  });

  describe('Permission management', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should open dialog when adding permission', () => {
      component.addPermission();

      expect(mockDialogService.createPermission).toHaveBeenCalledWith(
        'Add Permission',
        {}
      );
    });

    it('should create permission when dialog is confirmed', () => {
      mockDialogService.createPermission.and.returnValue(
        of({
          permission: {
            key: 'NewPermission',
            description: 'New permission description',
          },
        }) as any
      );

      component.addPermission();

      expect(mockPermissionService.createPermission).toHaveBeenCalledWith({
        name: 'NewPermission',
        description: 'New permission description',
      });
    });

    it('should not create permission when key is empty', () => {
      mockDialogService.createPermission.and.returnValue(
        of({ permission: { key: '' } }) as any
      );

      component.addPermission();

      expect(mockPermissionService.createPermission).not.toHaveBeenCalled();
    });

    it('should reload permissions after creating', (done) => {
      mockDialogService.createPermission.and.returnValue(
        of({ permission: { key: 'NewPerm', description: 'Desc' } }) as any
      );

      component.addPermission();

      setTimeout(() => {
        expect(mockPermissionService.getPermissions).toHaveBeenCalledTimes(2); // Initial + reload
        done();
      }, 100);
    });

    it('should open dialog when editing permission', () => {
      const permission = mockPermissions[0];

      component.editPermission(permission);

      expect(mockDialogService.createPermission).toHaveBeenCalledWith(
        'Edit Permission',
        permission
      );
    });

    it('should update permission when edit is confirmed', () => {
      mockDialogService.createPermission.and.returnValue(
        of({
          permission: {
            id: 'perm-1',
            name: 'UpdatedPermission',
            description: 'Updated description',
          },
        }) as any
      );

      component.editPermission(mockPermissions[0]);

      expect(mockPermissionService.updatePermission).toHaveBeenCalledWith(
        'perm-1',
        {
          name: 'UpdatedPermission',
          description: 'Updated description',
        }
      );
    });

    it('should not update permission when name is empty', () => {
      mockDialogService.createPermission.and.returnValue(
        of({ permission: { name: '' } }) as any
      );

      component.editPermission(mockPermissions[0]);

      expect(mockPermissionService.updatePermission).not.toHaveBeenCalled();
    });

    it('should open confirm dialog when deleting permission', () => {
      const permission = mockPermissions[0];

      component.executePermissionAction('delete', permission);

      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Delete Permission',
        'Are you sure you want to delete ViewViews?'
      );
    });

    it('should delete permission when confirmed', () => {
      mockDialogService.confirm.and.returnValue(of(true));

      component.executePermissionAction('delete', mockPermissions[0]);

      expect(mockPermissionService.deletePermission).toHaveBeenCalledWith('perm-1');
    });

    it('should not delete permission when cancelled', () => {
      mockDialogService.confirm.and.returnValue(of(false));

      component.executePermissionAction('delete', mockPermissions[0]);

      expect(mockPermissionService.deletePermission).not.toHaveBeenCalled();
    });

    it('should execute edit action', () => {
      spyOn(component, 'editPermission');

      component.executePermissionAction('edit', mockPermissions[0]);

      expect(component.editPermission).toHaveBeenCalledWith(mockPermissions[0]);
    });
  });

  describe('Role management', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should open dialog when adding role', () => {
      component.addRole();

      expect(mockDialogService.createRole).toHaveBeenCalledWith('Add Role', '');
    });

    it('should create role when dialog is confirmed', () => {
      mockDialogService.createRole.and.returnValue(of({ name: 'New Role', value: '' }) as any);

      component.addRole();

      expect(mockRoleService.createRole).toHaveBeenCalledWith({
        name: 'New Role',
      });
    });

    it('should not create role when name is empty', () => {
      mockDialogService.createRole.and.returnValue(of({ name: '', value: '' }) as any);

      component.addRole();

      expect(mockRoleService.createRole).not.toHaveBeenCalled();
    });

    it('should reload roles after creating', (done) => {
      mockDialogService.createRole.and.returnValue(of({ name: 'New Role', value: '' }) as any);

      component.addRole();

      setTimeout(() => {
        expect(mockRoleService.getRoles).toHaveBeenCalledTimes(2); // Initial + reload
        done();
      }, 100);
    });

    it('should open dialog when editing role', () => {
      const role = mockRoles[0];

      component.editRole(role);

      expect(mockDialogService.createRole).toHaveBeenCalledWith(
        'Edit Role',
        'Administrator'
      );
    });

    it('should update role when edit is confirmed', () => {
      mockDialogService.createRole.and.returnValue(of({ name: 'Updated Role', value: '' }) as any);

      component.editRole(mockRoles[0]);

      expect(mockRoleService.updateRole).toHaveBeenCalledWith('role-1', {
        name: 'Updated Role',
      });
    });

    it('should not update role when name is empty', () => {
      mockDialogService.createRole.and.returnValue(of({ name: '', value: '' }) as any);

      component.editRole(mockRoles[0]);

      expect(mockRoleService.updateRole).not.toHaveBeenCalled();
    });

    it('should open confirm dialog when deleting role', () => {
      const role = mockRoles[0];

      component.executeRoleAction('delete', role);

      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Delete Role',
        'Are you sure you want to delete Administrator?'
      );
    });

    it('should delete role when confirmed', () => {
      mockDialogService.confirm.and.returnValue(of(true));

      component.executeRoleAction('delete', mockRoles[0]);

      expect(mockRoleService.deleteRole).toHaveBeenCalledWith('role-1');
    });

    it('should not delete role when cancelled', () => {
      mockDialogService.confirm.and.returnValue(of(false));

      component.executeRoleAction('delete', mockRoles[0]);

      expect(mockRoleService.deleteRole).not.toHaveBeenCalled();
    });

    it('should execute edit action', () => {
      spyOn(component, 'editRole');

      component.executeRoleAction('edit', mockRoles[0]);

      expect(component.editRole).toHaveBeenCalledWith(mockRoles[0]);
    });

    it('should open select permissions dialog', () => {
      component.executeRoleAction('select', mockRoles[0]);

      expect(mockDialogService.selectRolePermissions).toHaveBeenCalledWith(
        'Select Permissions',
        mockRoles[0],
        mockPermissions
      );
    });

    it('should reload roles after selecting permissions', (done) => {
      mockDialogService.selectRolePermissions.and.returnValue(of(null));

      component.executeRoleAction('select', mockRoles[0]);

      setTimeout(() => {
        expect(mockRoleService.getRoles).toHaveBeenCalledTimes(2); // Initial + reload
        done();
      }, 100);
    });
  });

  describe('Permission filtering', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should apply permission filter', () => {
      component.applyPermissionFilter('ViewViews');

      expect(component.permissionDataSource.filter).toBe('viewviews');
      expect(component.filterPermissionString).toBe('ViewViews');
    });

    it('should convert filter to lowercase', () => {
      component.applyPermissionFilter('VIEWVIEWS');

      expect(component.permissionDataSource.filter).toBe('viewviews');
    });

    it('should clear permission filter', () => {
      component.applyPermissionFilter('ViewViews');
      component.clearPermissionFilter();

      expect(component.permissionDataSource.filter).toBe('');
      expect(component.filterPermissionString).toBe('');
    });
  });

  describe('Role filtering', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should apply role filter', () => {
      component.applyRoleFilter('Administrator');

      expect(component.roleDataSource.filter).toBe('administrator');
      expect(component.filterRoleString).toBe('Administrator');
    });

    it('should convert filter to lowercase', () => {
      component.applyRoleFilter('ADMINISTRATOR');

      expect(component.roleDataSource.filter).toBe('administrator');
    });

    it('should clear role filter', () => {
      component.applyRoleFilter('Administrator');
      component.clearRoleFilter();

      expect(component.roleDataSource.filter).toBe('');
      expect(component.filterRoleString).toBe('');
    });
  });

  describe('Action arrays', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should define permission actions', () => {
      expect(component.permissionActions).toEqual([
        { Value: 'edit', Text: 'Edit Permission' },
        { Value: 'delete', Text: 'Delete Permission' },
      ]);
    });

    it('should define role actions', () => {
      expect(component.roleActions).toEqual([
        { Value: 'select', Text: 'Select Permissions' },
        { Value: 'edit', Text: 'Edit Role' },
        { Value: 'delete', Text: 'Delete Role' },
      ]);
    });
  });
});
