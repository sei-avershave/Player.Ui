// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { RolesPermissionsSelectComponent, ObjectType } from './roles-permissions-select.component';
import { UserService } from '../../../generated/player-api/api/user.service';
import { TeamService } from '../../../generated/player-api/api/team.service';
import { RolesService } from '../../../services/roles/roles.service';
import { TeamRolesService } from '../../../services/roles/team-roles.service';
import { TeamPermissionsService } from '../../../services/permissions/team-permissions.service';
import { BehaviorSubject, of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { User, Team, Permission, Role, TeamRole, TeamPermissionModel } from '../../../generated/player-api';

describe('RolesPermissionsSelectComponent', () => {
  let component: RolesPermissionsSelectComponent;
  let fixture: ComponentFixture<RolesPermissionsSelectComponent>;
  let mockUserService: jasmine.SpyObj<UserService>;
  let mockTeamService: jasmine.SpyObj<TeamService>;
  let mockRolesService: jasmine.SpyObj<RolesService>;
  let mockTeamRolesService: jasmine.SpyObj<TeamRolesService>;
  let mockTeamPermissionsService: jasmine.SpyObj<TeamPermissionsService>;
  let rolesSubject: BehaviorSubject<Role[]>;
  let teamRolesSubject: BehaviorSubject<TeamRole[]>;
  let teamPermissionsSubject: BehaviorSubject<TeamPermissionModel[]>;

  const mockUser: User = {
    id: 'user-1',
    name: 'Test User',
    roleId: 'role-1',
  } as User;

  const mockTeam: Team = {
    id: 'team-1',
    name: 'Test Team',
    roleId: 'team-role-1',
    permissions: [
      { id: 'perm-1', name: 'ViewTeam' } as TeamPermissionModel,
    ],
  } as Team;

  const mockRoles: Role[] = [
    { id: 'role-1', name: 'Administrator' } as Role,
    { id: 'role-2', name: 'User' } as Role,
  ];

  const mockTeamRoles: TeamRole[] = [
    { id: 'team-role-1', name: 'Team Admin' } as TeamRole,
    { id: 'team-role-2', name: 'Team Member' } as TeamRole,
  ];

  const mockTeamPermissions: TeamPermissionModel[] = [
    { id: 'perm-1', name: 'ViewTeam' } as TeamPermissionModel,
    { id: 'perm-2', name: 'ManageTeam' } as TeamPermissionModel,
  ];

  beforeEach(waitForAsync(() => {
    rolesSubject = new BehaviorSubject<Role[]>(mockRoles);
    teamRolesSubject = new BehaviorSubject<TeamRole[]>(mockTeamRoles);
    teamPermissionsSubject = new BehaviorSubject<TeamPermissionModel[]>(mockTeamPermissions);

    mockUserService = jasmine.createSpyObj('UserService', ['updateUser']);
    mockUserService.updateUser.and.returnValue(of(mockUser) as any);

    mockTeamService = jasmine.createSpyObj('TeamService', ['updateTeam']);
    mockTeamService.updateTeam.and.returnValue(of(mockTeam) as any);

    mockRolesService = jasmine.createSpyObj('RolesService', ['getRoles']);
    Object.defineProperty(mockRolesService, 'roles$', {
      get: () => rolesSubject.asObservable(),
    });

    mockTeamRolesService = jasmine.createSpyObj('TeamRolesService', ['getRoles']);
    Object.defineProperty(mockTeamRolesService, 'roles$', {
      get: () => teamRolesSubject.asObservable(),
    });

    mockTeamPermissionsService = jasmine.createSpyObj('TeamPermissionsService', [
      'load',
      'addToTeam',
      'removeFromTeam',
    ]);
    Object.defineProperty(mockTeamPermissionsService, 'teamPermissions$', {
      get: () => teamPermissionsSubject.asObservable(),
    });
    mockTeamPermissionsService.addToTeam.and.returnValue(of(null) as any);
    mockTeamPermissionsService.removeFromTeam.and.returnValue(of(null) as any);

    TestBed.configureTestingModule({
      declarations: [RolesPermissionsSelectComponent],
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: TeamService, useValue: mockTeamService },
        { provide: RolesService, useValue: mockRolesService },
        { provide: TeamRolesService, useValue: mockTeamRolesService },
        { provide: TeamPermissionsService, useValue: mockTeamPermissionsService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(RolesPermissionsSelectComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Initialization with User', () => {
    beforeEach(() => {
      createComponent();
      component.user = { ...mockUser };
    });

    it('should set subject type to User', () => {
      fixture.detectChanges();

      expect(component.subjectType).toBe(ObjectType.User);
    });

    it('should set subject to user', () => {
      fixture.detectChanges();

      expect(component.subject).toEqual(component.user);
    });

    it('should load system roles', () => {
      fixture.detectChanges();

      expect(component.roles$).toBeDefined();
    });

    it('should set selectedRole from user roleId', () => {
      fixture.detectChanges();

      expect(component.selectedRole).toBe('role-1');
    });

    it('should not show permissions for user', () => {
      fixture.detectChanges();

      expect(component.showPermissions).toBe(false);
    });
  });

  describe('Initialization with Team', () => {
    beforeEach(() => {
      createComponent();
      component.team = {
        ...mockTeam,
        permissions: mockTeam.permissions ? [...mockTeam.permissions] : [],
      };
    });

    it('should set subject type to Team', () => {
      fixture.detectChanges();

      expect(component.subjectType).toBe(ObjectType.Team);
    });

    it('should set subject to team', () => {
      fixture.detectChanges();

      expect(component.subject).toEqual(component.team);
    });

    it('should load team roles', () => {
      fixture.detectChanges();

      expect(component.roles$).toBeDefined();
    });

    it('should load team permissions', () => {
      fixture.detectChanges();

      expect(component.permissions$).toBeDefined();
    });

    it('should set selectedRole from team roleId', () => {
      fixture.detectChanges();

      expect(component.selectedRole).toBe('team-role-1');
    });

    it('should show permissions for team', () => {
      fixture.detectChanges();

      expect(component.showPermissions).toBe(true);
    });

    it('should populate selectedPermissions from team permissions', () => {
      fixture.detectChanges();

      expect(component.selectedPermissions).toEqual(['perm-1']);
    });

    it('should handle team with no permissions', () => {
      component.team = { ...mockTeam, permissions: [] };

      fixture.detectChanges();

      expect(component.selectedPermissions).toEqual([]);
    });

    it('should handle team with null permissions', () => {
      component.team = { ...mockTeam, permissions: null };

      fixture.detectChanges();

      expect(component.selectedPermissions).toEqual([]);
    });
  });

  describe('Initialization validation', () => {
    it('should handle when both user and team are provided', () => {
      createComponent();
      component.user = mockUser;
      component.team = mockTeam;
      spyOn(console, 'log');

      component.ngOnInit();

      expect(console.log).toHaveBeenCalled();
      expect(component.subjectType).toBe(ObjectType.Unknown);
    });

    it('should handle when neither user nor team are provided', () => {
      createComponent();
      spyOn(console, 'log');

      component.ngOnInit();

      expect(console.log).toHaveBeenCalled();
      expect(component.subjectType).toBe(ObjectType.Unknown);
    });
  });

  describe('Role updates', () => {
    it('should update user role via API', () => {
      createComponent();
      component.user = { ...mockUser };
      fixture.detectChanges();

      component.updateRole('role-2');

      expect(component.subject.roleId).toBe('role-2');
      expect(mockUserService.updateUser).toHaveBeenCalledWith(
        'user-1',
        jasmine.objectContaining({ roleId: 'role-2' })
      );
    });

    it('should update team role via API', () => {
      createComponent();
      component.team = { ...mockTeam };
      fixture.detectChanges();

      component.updateRole('team-role-2');

      expect(component.subject.roleId).toBe('team-role-2');
      expect(mockTeamService.updateTeam).toHaveBeenCalledWith(
        'team-1',
        jasmine.objectContaining({ roleId: 'team-role-2' })
      );
    });

    it('should set roleId to null when empty string is provided', () => {
      createComponent();
      component.user = { ...mockUser };
      fixture.detectChanges();

      component.updateRole('');

      expect(component.subject.roleId).toBeNull();
    });

    it('should not call API when subject type is Unknown', () => {
      createComponent();
      component.subjectType = ObjectType.Unknown;
      component.subject = {};
      fixture.detectChanges();

      component.updateRole('role-2');

      expect(mockUserService.updateUser).not.toHaveBeenCalled();
      expect(mockTeamService.updateTeam).not.toHaveBeenCalled();
    });
  });

  describe('Permission updates (Team only)', () => {
    beforeEach(() => {
      createComponent();
      component.team = {
        ...mockTeam,
        permissions: mockTeam.permissions ? [...mockTeam.permissions] : [],
      };
      fixture.detectChanges();
    });

    it('should add permission to team when checked', () => {
      const permission = mockTeamPermissions[1]; // ManageTeam

      component.updatePermissions(permission, true);

      expect(mockTeamPermissionsService.addToTeam).toHaveBeenCalledWith(
        'team-1',
        'perm-2'
      );
    });

    it('should remove permission from team when unchecked', () => {
      const permission = mockTeamPermissions[0]; // ViewTeam (already in team)

      component.updatePermissions(permission, false);

      expect(mockTeamPermissionsService.removeFromTeam).toHaveBeenCalledWith(
        'team-1',
        'perm-1'
      );
    });

    it('should add permission to subject permissions array when checked', () => {
      const permission = mockTeamPermissions[1];
      const initialLength = component.subject.permissions.length;

      component.updatePermissions(permission, true);

      expect(component.subject.permissions.length).toBe(initialLength + 1);
      expect(component.subject.permissions).toContain(permission);
    });
  });

  describe('Selected permissions initialization', () => {
    it('should initialize with multiple permissions', () => {
      createComponent();
      component.team = {
        ...mockTeam,
        permissions: [
          { id: 'perm-1', name: 'ViewTeam' } as TeamPermissionModel,
          { id: 'perm-2', name: 'ManageTeam' } as TeamPermissionModel,
        ],
      };

      fixture.detectChanges();

      expect(component.selectedPermissions).toEqual(['perm-1', 'perm-2']);
    });

    it('should initialize selectedPermissions as empty array for teams', () => {
      createComponent();
      component.team = { ...mockTeam, permissions: [] };

      fixture.detectChanges();

      expect(component.selectedPermissions).toEqual([]);
    });
  });

  describe('Observable assignments', () => {
    it('should assign roles$ from rolesService for user', (done) => {
      createComponent();
      component.user = { ...mockUser };
      fixture.detectChanges();

      component.roles$.subscribe((roles: Role[]) => {
        expect(roles).toEqual(mockRoles);
        done();
      });
    });

    it('should assign roles$ from teamRolesService for team', (done) => {
      createComponent();
      component.team = { ...mockTeam };
      fixture.detectChanges();

      component.roles$.subscribe((roles: TeamRole[]) => {
        expect(roles).toEqual(mockTeamRoles);
        done();
      });
    });

    it('should assign permissions$ from teamPermissionsService for team', (done) => {
      createComponent();
      component.team = { ...mockTeam };
      fixture.detectChanges();

      component.permissions$.subscribe((permissions: TeamPermissionModel[]) => {
        expect(permissions).toEqual(mockTeamPermissions);
        done();
      });
    });
  });
});
