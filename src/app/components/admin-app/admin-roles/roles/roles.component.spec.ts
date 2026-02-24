/*
Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
*/

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { SystemRolesComponent } from './roles.component';
import { RolesService } from '../../../../services/roles/roles.service';
import { DialogService } from '../../../../services/dialog/dialog.service';
import { UserPermissionsService } from '../../../../services/permissions/user-permissions.service';
import { PermissionsService } from '../../../../services/permissions/permissions.service';
import { BehaviorSubject, of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { Permission, Role } from '../../../../generated/player-api';
import { MatCheckboxChange } from '@angular/material/checkbox';

describe('SystemRolesComponent', () => {
  let component: SystemRolesComponent;
  let fixture: ComponentFixture<SystemRolesComponent>;
  let mockRolesService: jasmine.SpyObj<RolesService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockPermissionsService: jasmine.SpyObj<PermissionsService>;
  let rolesSubject: BehaviorSubject<Role[]>;
  let permissionsSubject: BehaviorSubject<Permission[]>;

  const mockRoles: Role[] = [
    {
      id: 'role-1',
      name: 'Administrator',
      permissions: [
        { id: 'perm-1', name: 'ViewViews' } as Permission,
        { id: 'perm-2', name: 'ManageUsers' } as Permission,
      ],
      allPermissions: false,
      immutable: true,
    } as Role,
    {
      id: 'role-2',
      name: 'Editor',
      permissions: [{ id: 'perm-1', name: 'ViewViews' } as Permission],
      allPermissions: false,
      immutable: false,
    } as Role,
  ];

  const mockPermissions: Permission[] = [
    { id: 'perm-1', name: 'ViewViews', description: 'View views' } as Permission,
    {
      id: 'perm-2',
      name: 'ManageUsers',
      description: 'Manage users',
    } as Permission,
    {
      id: 'perm-3',
      name: 'CreateViews',
      description: 'Create views',
    } as Permission,
  ];

  beforeEach(waitForAsync(() => {
    rolesSubject = new BehaviorSubject<Role[]>([]);
    permissionsSubject = new BehaviorSubject<Permission[]>([]);

    mockRolesService = jasmine.createSpyObj('RolesService', [
      'getRoles',
      'createRole',
      'editRole',
      'deleteRole',
      'addPermission',
      'removePermission',
    ]);
    mockRolesService.getRoles.and.returnValue(of(mockRoles));
    mockRolesService.createRole.and.returnValue(of({} as Role));
    mockRolesService.editRole.and.returnValue(of({} as Role));
    mockRolesService.deleteRole.and.returnValue(of(null));
    mockRolesService.addPermission.and.returnValue(of({} as Permission));
    mockRolesService.removePermission.and.returnValue(of(null));
    Object.defineProperty(mockRolesService, 'roles$', {
      get: () => rolesSubject.asObservable(),
    });

    mockDialogService = jasmine.createSpyObj('DialogService', ['name', 'confirm']);

    mockUserPermissionsService = jasmine.createSpyObj('UserPermissionsService', [
      'hasPermission',
    ]);
    mockUserPermissionsService.hasPermission.and.returnValue(of(false));

    mockPermissionsService = jasmine.createSpyObj('PermissionsService', [
      'load',
      'createPermission',
    ]);
    mockPermissionsService.load.and.returnValue(of(mockPermissions));
    mockPermissionsService.createPermission.and.returnValue(
      of({} as Permission)
    );
    Object.defineProperty(mockPermissionsService, 'permissions$', {
      get: () => permissionsSubject.asObservable(),
    });

    TestBed.configureTestingModule({
      declarations: [SystemRolesComponent],
      providers: [
        { provide: RolesService, useValue: mockRolesService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: UserPermissionsService, useValue: mockUserPermissionsService },
        { provide: PermissionsService, useValue: mockPermissionsService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(SystemRolesComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Permission-based UI visibility', () => {
    it('should allow editing when user has ManageRoles permission', (done) => {
      mockUserPermissionsService.hasPermission.and.returnValue(of(true));
      createComponent();
      fixture.detectChanges();

      component.canEdit$.subscribe((canEdit) => {
        expect(canEdit).toBe(true);
        done();
      });
    });

    it('should prevent editing when user lacks ManageRoles permission', (done) => {
      mockUserPermissionsService.hasPermission.and.returnValue(of(false));
      createComponent();
      fixture.detectChanges();

      component.canEdit$.subscribe((canEdit) => {
        expect(canEdit).toBe(false);
        done();
      });
    });
  });

  describe('Data loading', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should load roles on initialization', () => {
      fixture.detectChanges();
      expect(mockRolesService.getRoles).toHaveBeenCalled();
    });

    it('should load permissions on initialization', () => {
      fixture.detectChanges();
      expect(mockPermissionsService.load).toHaveBeenCalled();
    });

    it('should include "All" permission in dataSource', (done) => {
      permissionsSubject.next(mockPermissions);
      fixture.detectChanges();

      component.dataSource$.subscribe((dataSource) => {
        const allPermission = dataSource.data.find(
          (p) => p.name === component.allPermission
        );
        expect(allPermission).toBeTruthy();
        expect(allPermission.description).toBe(
          'Gives permission to perform any action'
        );
        done();
      });
    });

    it('should have permissions plus "All" in dataSource', (done) => {
      permissionsSubject.next(mockPermissions);
      fixture.detectChanges();

      component.dataSource$.subscribe((dataSource) => {
        expect(dataSource.data.length).toBe(mockPermissions.length + 1);
        done();
      });
    });
  });

  describe('Role management', () => {
    beforeEach(() => {
      createComponent();
      rolesSubject.next(mockRoles);
      fixture.detectChanges();
    });

    it('should open dialog when addRole is called', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addRole();

      expect(mockDialogService.name).toHaveBeenCalledWith(
        'Create New Role?',
        '',
        { nameValue: '' }
      );
    });

    it('should create role when dialog is confirmed', () => {
      const newRoleName = 'New Role';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newRoleName })
      );

      component.addRole();

      expect(mockRolesService.createRole).toHaveBeenCalledWith({
        name: newRoleName,
      });
    });

    it('should not create role when dialog is cancelled', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addRole();

      expect(mockRolesService.createRole).not.toHaveBeenCalled();
    });

    it('should open dialog when renameRole is called', () => {
      const role = mockRoles[1];
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: role.name })
      );

      component.renameRole(role);

      expect(mockDialogService.name).toHaveBeenCalledWith(
        'Rename Role?',
        '',
        { nameValue: role.name }
      );
    });

    it('should rename role when dialog is confirmed', () => {
      const role = { ...mockRoles[1] };
      const newName = 'Renamed Role';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newName })
      );

      component.renameRole(role);

      expect(role.name).toBe(newName);
      expect(mockRolesService.editRole).toHaveBeenCalledWith(role);
    });

    it('should not rename role when dialog is cancelled', () => {
      const role = { ...mockRoles[1] };
      const originalName = role.name;
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: originalName })
      );

      component.renameRole(role);

      expect(mockRolesService.editRole).not.toHaveBeenCalled();
    });

    it('should open confirm dialog when deleteRole is called', () => {
      const role = mockRoles[1];
      mockDialogService.confirm.and.returnValue(of({ confirm: false }));

      component.deleteRole(role);

      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Delete Role?',
        `Are you sure you want to delete ${role.name}?`,
        {
          buttonTrueText: 'Delete',
          buttonFalseText: 'Cancel',
        }
      );
    });

    it('should delete role when confirmed', () => {
      const role = mockRoles[1];
      mockDialogService.confirm.and.returnValue(of({ confirm: true }));

      component.deleteRole(role);

      expect(mockRolesService.deleteRole).toHaveBeenCalledWith(role.id);
    });

    it('should not delete role when cancelled', () => {
      const role = mockRoles[1];
      mockDialogService.confirm.and.returnValue(of({ confirm: false }));

      component.deleteRole(role);

      expect(mockRolesService.deleteRole).not.toHaveBeenCalled();
    });
  });

  describe('Permission management', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should open dialog when addPermission is called', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addPermission();

      expect(mockDialogService.name).toHaveBeenCalledWith(
        'Create New Permission?',
        '',
        { nameValue: '' }
      );
    });

    it('should create permission when dialog is confirmed', () => {
      const newPermissionName = 'NewPermission';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newPermissionName })
      );

      component.addPermission();

      expect(mockPermissionsService.createPermission).toHaveBeenCalledWith({
        name: newPermissionName,
      });
    });

    it('should not create permission when dialog is cancelled', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addPermission();

      expect(mockPermissionsService.createPermission).not.toHaveBeenCalled();
    });
  });

  describe('Permission checking', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should return true for "All" permission when role has allPermissions', () => {
      const role = { ...mockRoles[0], allPermissions: true };
      const allPermission = {
        name: component.allPermission,
      } as Permission;

      const result = component.hasPermission(allPermission, role);

      expect(result).toBe(true);
    });

    it('should return false for "All" permission when role does not have allPermissions', () => {
      const role = { ...mockRoles[0], allPermissions: false };
      const allPermission = {
        name: component.allPermission,
      } as Permission;

      const result = component.hasPermission(allPermission, role);

      expect(result).toBe(false);
    });

    it('should return true when role has specific permission', () => {
      const role = mockRoles[0];
      const permission = mockPermissions[0];

      const result = component.hasPermission(permission, role);

      expect(result).toBe(true);
    });

    it('should return false when role does not have specific permission', () => {
      const role = mockRoles[1];
      const permission = mockPermissions[1]; // ManageUsers

      const result = component.hasPermission(permission, role);

      expect(result).toBe(false);
    });
  });

  describe('Permission setting', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should set allPermissions when "All" permission is checked', () => {
      const role = { ...mockRoles[0] };
      const allPermission = {
        name: component.allPermission,
      } as Permission;
      const event = { checked: true } as MatCheckboxChange;

      component.setPermission(allPermission, role, event);

      expect(role.allPermissions).toBe(true);
      expect(mockRolesService.editRole).toHaveBeenCalledWith(role);
    });

    it('should unset allPermissions when "All" permission is unchecked', () => {
      const role = { ...mockRoles[0], allPermissions: true };
      const allPermission = {
        name: component.allPermission,
      } as Permission;
      const event = { checked: false } as MatCheckboxChange;

      component.setPermission(allPermission, role, event);

      expect(role.allPermissions).toBe(false);
      expect(mockRolesService.editRole).toHaveBeenCalledWith(role);
    });

    it('should add permission when checkbox is checked and role does not have it', () => {
      const role = mockRoles[1]; // Editor role, only has ViewViews
      const permission = mockPermissions[1]; // ManageUsers
      const event = { checked: true } as MatCheckboxChange;

      component.setPermission(permission, role, event);

      expect(mockRolesService.addPermission).toHaveBeenCalledWith(
        role.id,
        permission
      );
    });

    it('should not add permission when checkbox is checked and role already has it', () => {
      const role = mockRoles[0]; // Administrator role, has ViewViews
      const permission = mockPermissions[0]; // ViewViews
      const event = { checked: true } as MatCheckboxChange;

      component.setPermission(permission, role, event);

      expect(mockRolesService.addPermission).not.toHaveBeenCalled();
    });

    it('should remove permission when checkbox is unchecked', () => {
      const role = mockRoles[0]; // Administrator role, has ViewViews
      const permission = mockPermissions[0]; // ViewViews
      const event = { checked: false } as MatCheckboxChange;

      component.setPermission(permission, role, event);

      expect(mockRolesService.removePermission).toHaveBeenCalledWith(
        role.id,
        permission.id
      );
    });
  });

  describe('Displayed columns', () => {
    beforeEach(() => {
      createComponent();
      rolesSubject.next(mockRoles);
      fixture.detectChanges();
    });

    it('should include permissions column and role columns', (done) => {
      component.displayedColumns$.subscribe((columns) => {
        expect(columns).toContain('permissions');
        expect(columns).toContain('Administrator');
        expect(columns).toContain('Editor');
        expect(columns.length).toBe(3); // permissions + 2 roles
        done();
      });
    });

    it('should update displayed columns when roles change', (done) => {
      const newRoles = [
        ...mockRoles,
        {
          id: 'role-3',
          name: 'Viewer',
          permissions: [],
          allPermissions: false,
          immutable: false,
        } as Role,
      ];
      rolesSubject.next(newRoles);

      component.displayedColumns$.subscribe((columns) => {
        expect(columns.length).toBe(4); // permissions + 3 roles
        expect(columns).toContain('Viewer');
        done();
      });
    });
  });

  describe('Track by function', () => {
    it('should return item id', () => {
      createComponent();
      const item = { id: 'test-id' };

      const result = component.trackById(0, item);

      expect(result).toBe('test-id');
    });
  });
});
