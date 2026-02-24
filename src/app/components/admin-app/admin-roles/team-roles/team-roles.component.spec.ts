/*
Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
*/

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { TeamRolesComponent } from './team-roles.component';
import { TeamRolesService } from '../../../../services/roles/team-roles.service';
import { DialogService } from '../../../../services/dialog/dialog.service';
import { UserPermissionsService } from '../../../../services/permissions/user-permissions.service';
import { TeamPermissionsService } from '../../../../services/permissions/team-permissions.service';
import { BehaviorSubject, of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TeamPermissionModel, TeamRole } from '../../../../generated/player-api';
import { MatCheckboxChange } from '@angular/material/checkbox';

describe('TeamRolesComponent', () => {
  let component: TeamRolesComponent;
  let fixture: ComponentFixture<TeamRolesComponent>;
  let mockTeamRolesService: jasmine.SpyObj<TeamRolesService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockTeamPermissionsService: jasmine.SpyObj<TeamPermissionsService>;
  let rolesSubject: BehaviorSubject<TeamRole[]>;
  let permissionsSubject: BehaviorSubject<TeamPermissionModel[]>;

  const mockTeamRoles: TeamRole[] = [
    {
      id: 'team-role-1',
      name: 'Team Admin',
      permissions: [
        { id: 'team-perm-1', name: 'ViewTeam' } as TeamPermissionModel,
        { id: 'team-perm-2', name: 'ManageTeam' } as TeamPermissionModel,
      ],
      allPermissions: false,
      immutable: true,
    } as TeamRole,
    {
      id: 'team-role-2',
      name: 'Team Member',
      permissions: [{ id: 'team-perm-1', name: 'ViewTeam' } as TeamPermissionModel],
      allPermissions: false,
      immutable: false,
    } as TeamRole,
  ];

  const mockTeamPermissions: TeamPermissionModel[] = [
    {
      id: 'team-perm-1',
      name: 'ViewTeam',
      description: 'View team',
    } as TeamPermissionModel,
    {
      id: 'team-perm-2',
      name: 'ManageTeam',
      description: 'Manage team',
    } as TeamPermissionModel,
    {
      id: 'team-perm-3',
      name: 'EditTeam',
      description: 'Edit team',
    } as TeamPermissionModel,
  ];

  beforeEach(waitForAsync(() => {
    rolesSubject = new BehaviorSubject<TeamRole[]>([]);
    permissionsSubject = new BehaviorSubject<TeamPermissionModel[]>([]);

    mockTeamRolesService = jasmine.createSpyObj('TeamRolesService', [
      'getRoles',
      'createRole',
      'editRole',
      'deleteRole',
      'addPermission',
      'removePermission',
    ]);
    mockTeamRolesService.getRoles.and.returnValue(of(mockTeamRoles));
    mockTeamRolesService.createRole.and.returnValue(of({} as TeamRole));
    mockTeamRolesService.editRole.and.returnValue(of({} as TeamRole));
    mockTeamRolesService.deleteRole.and.returnValue(of(null));
    mockTeamRolesService.addPermission.and.returnValue(
      of({} as TeamPermissionModel)
    );
    mockTeamRolesService.removePermission.and.returnValue(of(null));
    Object.defineProperty(mockTeamRolesService, 'roles$', {
      get: () => rolesSubject.asObservable(),
    });

    mockDialogService = jasmine.createSpyObj('DialogService', ['name', 'confirm']);

    mockUserPermissionsService = jasmine.createSpyObj('UserPermissionsService', [
      'hasPermission',
    ]);
    mockUserPermissionsService.hasPermission.and.returnValue(of(false));

    mockTeamPermissionsService = jasmine.createSpyObj('TeamPermissionsService', [
      'load',
      'createTeamPermission',
    ]);
    mockTeamPermissionsService.load.and.returnValue(of(mockTeamPermissions));
    mockTeamPermissionsService.createTeamPermission.and.returnValue(
      of({} as TeamPermissionModel)
    );
    Object.defineProperty(mockTeamPermissionsService, 'teamPermissions$', {
      get: () => permissionsSubject.asObservable(),
    });

    TestBed.configureTestingModule({
      declarations: [TeamRolesComponent],
      providers: [
        { provide: TeamRolesService, useValue: mockTeamRolesService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: UserPermissionsService, useValue: mockUserPermissionsService },
        { provide: TeamPermissionsService, useValue: mockTeamPermissionsService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(TeamRolesComponent);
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

    it('should load team roles on initialization', () => {
      fixture.detectChanges();
      expect(mockTeamRolesService.getRoles).toHaveBeenCalled();
    });

    it('should load team permissions on initialization', () => {
      fixture.detectChanges();
      expect(mockTeamPermissionsService.load).toHaveBeenCalled();
    });

    it('should include "All" permission in dataSource', (done) => {
      permissionsSubject.next(mockTeamPermissions);
      fixture.detectChanges();

      component.dataSource$.subscribe((dataSource) => {
        const allPermission = dataSource.data.find(
          (p) => p.name === component.allPermission
        );
        expect(allPermission).toBeTruthy();
        expect(allPermission.description).toBe(
          'Gives permission to perform any action within the View of the Team'
        );
        done();
      });
    });

    it('should have permissions plus "All" in dataSource', (done) => {
      permissionsSubject.next(mockTeamPermissions);
      fixture.detectChanges();

      component.dataSource$.subscribe((dataSource) => {
        expect(dataSource.data.length).toBe(mockTeamPermissions.length + 1);
        done();
      });
    });
  });

  describe('Team role management', () => {
    beforeEach(() => {
      createComponent();
      rolesSubject.next(mockTeamRoles);
      fixture.detectChanges();
    });

    it('should open dialog when addRole is called', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addRole();

      expect(mockDialogService.name).toHaveBeenCalledWith(
        'Create New Team Role?',
        '',
        { nameValue: '' }
      );
    });

    it('should create team role when dialog is confirmed', () => {
      const newRoleName = 'New Team Role';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newRoleName })
      );

      component.addRole();

      expect(mockTeamRolesService.createRole).toHaveBeenCalledWith({
        name: newRoleName,
      });
    });

    it('should not create team role when dialog is cancelled', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addRole();

      expect(mockTeamRolesService.createRole).not.toHaveBeenCalled();
    });

    it('should open dialog when renameRole is called', () => {
      const role = mockTeamRoles[1];
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: role.name })
      );

      component.renameRole(role);

      expect(mockDialogService.name).toHaveBeenCalledWith('Rename Role?', '', {
        nameValue: role.name,
      });
    });

    it('should rename team role when dialog is confirmed', () => {
      const role = { ...mockTeamRoles[1] };
      const newName = 'Renamed Team Role';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newName })
      );

      component.renameRole(role);

      expect(role.name).toBe(newName);
      expect(mockTeamRolesService.editRole).toHaveBeenCalledWith(role.id, role);
    });

    it('should not rename team role when dialog is cancelled', () => {
      const role = { ...mockTeamRoles[1] };
      const originalName = role.name;
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: originalName })
      );

      component.renameRole(role);

      expect(mockTeamRolesService.editRole).not.toHaveBeenCalled();
    });

    it('should open confirm dialog when deleteRole is called', () => {
      const role = mockTeamRoles[1];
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

    it('should delete team role when confirmed', () => {
      const role = mockTeamRoles[1];
      mockDialogService.confirm.and.returnValue(of({ confirm: true }));

      component.deleteRole(role);

      expect(mockTeamRolesService.deleteRole).toHaveBeenCalledWith(role.id);
    });

    it('should not delete team role when cancelled', () => {
      const role = mockTeamRoles[1];
      mockDialogService.confirm.and.returnValue(of({ confirm: false }));

      component.deleteRole(role);

      expect(mockTeamRolesService.deleteRole).not.toHaveBeenCalled();
    });
  });

  describe('Team permission management', () => {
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
        'Create New Team Permission?',
        '',
        { nameValue: '' }
      );
    });

    it('should create team permission when dialog is confirmed', () => {
      const newPermissionName = 'NewTeamPermission';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newPermissionName })
      );

      component.addPermission();

      expect(
        mockTeamPermissionsService.createTeamPermission
      ).toHaveBeenCalledWith({
        name: newPermissionName,
      });
    });

    it('should not create team permission when dialog is cancelled', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.addPermission();

      expect(
        mockTeamPermissionsService.createTeamPermission
      ).not.toHaveBeenCalled();
    });
  });

  describe('Permission checking', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should return true for "All" permission when role has allPermissions', () => {
      const role = { ...mockTeamRoles[0], allPermissions: true };
      const allPermission = {
        name: component.allPermission,
      } as TeamPermissionModel;

      const result = component.hasPermission(allPermission, role);

      expect(result).toBe(true);
    });

    it('should return false for "All" permission when role does not have allPermissions', () => {
      const role = { ...mockTeamRoles[0], allPermissions: false };
      const allPermission = {
        name: component.allPermission,
      } as TeamPermissionModel;

      const result = component.hasPermission(allPermission, role);

      expect(result).toBe(false);
    });

    it('should return true when role has specific permission', () => {
      const role = mockTeamRoles[0];
      const permission = mockTeamPermissions[0];

      const result = component.hasPermission(permission, role);

      expect(result).toBe(true);
    });

    it('should return false when role does not have specific permission', () => {
      const role = mockTeamRoles[1];
      const permission = mockTeamPermissions[1]; // ManageTeam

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
      const role = { ...mockTeamRoles[0] };
      const allPermission = {
        name: component.allPermission,
      } as TeamPermissionModel;
      const event = { checked: true } as MatCheckboxChange;

      component.setPermission(allPermission, role, event);

      expect(role.allPermissions).toBe(true);
      expect(mockTeamRolesService.editRole).toHaveBeenCalledWith(
        role.id,
        role
      );
    });

    it('should unset allPermissions when "All" permission is unchecked', () => {
      const role = { ...mockTeamRoles[0], allPermissions: true };
      const allPermission = {
        name: component.allPermission,
      } as TeamPermissionModel;
      const event = { checked: false } as MatCheckboxChange;

      component.setPermission(allPermission, role, event);

      expect(role.allPermissions).toBe(false);
      expect(mockTeamRolesService.editRole).toHaveBeenCalledWith(
        role.id,
        role
      );
    });

    it('should add permission when checkbox is checked and role does not have it', () => {
      const role = mockTeamRoles[1]; // Team Member, only has ViewTeam
      const permission = mockTeamPermissions[1]; // ManageTeam
      const event = { checked: true } as MatCheckboxChange;

      component.setPermission(permission, role, event);

      expect(mockTeamRolesService.addPermission).toHaveBeenCalledWith(
        role.id,
        permission
      );
    });

    it('should not add permission when checkbox is checked and role already has it', () => {
      const role = mockTeamRoles[0]; // Team Admin, has ViewTeam
      const permission = mockTeamPermissions[0]; // ViewTeam
      const event = { checked: true } as MatCheckboxChange;

      component.setPermission(permission, role, event);

      expect(mockTeamRolesService.addPermission).not.toHaveBeenCalled();
    });

    it('should remove permission when checkbox is unchecked', () => {
      const role = mockTeamRoles[0]; // Team Admin, has ViewTeam
      const permission = mockTeamPermissions[0]; // ViewTeam
      const event = { checked: false } as MatCheckboxChange;

      component.setPermission(permission, role, event);

      expect(mockTeamRolesService.removePermission).toHaveBeenCalledWith(
        role.id,
        permission.id
      );
    });
  });

  describe('Displayed columns', () => {
    beforeEach(() => {
      createComponent();
      rolesSubject.next(mockTeamRoles);
      fixture.detectChanges();
    });

    it('should include permissions column and role columns', (done) => {
      component.displayedColumns$.subscribe((columns) => {
        expect(columns).toContain('permissions');
        expect(columns).toContain('Team Admin');
        expect(columns).toContain('Team Member');
        expect(columns.length).toBe(3); // permissions + 2 roles
        done();
      });
    });

    it('should update displayed columns when roles change', (done) => {
      const newRoles = [
        ...mockTeamRoles,
        {
          id: 'team-role-3',
          name: 'Team Viewer',
          permissions: [],
          allPermissions: false,
          immutable: false,
        } as TeamRole,
      ];
      rolesSubject.next(newRoles);

      component.displayedColumns$.subscribe((columns) => {
        expect(columns.length).toBe(4); // permissions + 3 roles
        expect(columns).toContain('Team Viewer');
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
