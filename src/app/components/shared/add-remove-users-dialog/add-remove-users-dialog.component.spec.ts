// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import {
  AddRemoveUsersDialogComponent,
  TeamUser,
} from './add-remove-users-dialog.component';
import {
  User,
  UserService,
  Team,
  TeamService,
  TeamMembershipService,
  TeamMembership,
  TeamRole,
  TeamPermissionModel,
} from '../../../generated/player-api';
import { MatLegacyDialogRef as MatDialogRef } from '@angular/material/legacy-dialog';
import { TeamRolesService } from '../../../services/roles/team-roles.service';
import { of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyPageEvent as PageEvent } from '@angular/material/legacy-paginator';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('AddRemoveUsersDialogComponent', () => {
  let component: AddRemoveUsersDialogComponent;
  let fixture: ComponentFixture<AddRemoveUsersDialogComponent>;
  let mockDialogRef: jasmine.SpyObj<
    MatDialogRef<AddRemoveUsersDialogComponent>
  >;
  let mockUserService: jasmine.SpyObj<UserService>;
  let mockTeamService: jasmine.SpyObj<TeamService>;
  let mockTeamMembershipService: jasmine.SpyObj<TeamMembershipService>;
  let mockRoleService: jasmine.SpyObj<TeamRolesService>;

  const mockUsers: User[] = [
    {
      id: 'user-1',
      name: 'Alice Smith',
    } as User,
    {
      id: 'user-2',
      name: 'Bob Jones',
    } as User,
    {
      id: 'user-3',
      name: 'Charlie Brown',
    } as User,
  ];

  const mockTeam: Team = {
    id: 'team-1',
    name: 'Test Team',
    viewId: 'view-1',
  } as Team;

  const mockTeamMemberships: TeamMembership[] = [
    {
      id: 'membership-1',
      userId: 'user-1',
      teamId: 'team-1',
      roleId: 'role-1',
      roleName: 'Admin',
    } as TeamMembership,
  ];

  const mockRoles: TeamRole[] = [
    {
      id: 'role-1',
      name: 'Admin',
      permissions: [] as TeamPermissionModel[],
    } as TeamRole,
    {
      id: 'role-2',
      name: 'Member',
      permissions: [] as TeamPermissionModel[],
    } as TeamRole,
  ];

  beforeEach(waitForAsync(() => {
    mockDialogRef = jasmine.createSpyObj('MatDialogRef', ['close']);
    mockUserService = jasmine.createSpyObj('UserService', [
      'getUsers',
      'getTeamUsers',
      'addUserToTeam',
      'removeUserFromTeam',
    ]);
    mockTeamService = jasmine.createSpyObj('TeamService', ['getTeam']);
    mockTeamMembershipService = jasmine.createSpyObj('TeamMembershipService', [
      'getTeamMemberships',
      'updateTeamMembership',
    ]);
    mockRoleService = jasmine.createSpyObj('TeamRolesService', ['getRoles']);

    // Default mock return values
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockUserService.getUsers.and.returnValue(of(mockUsers) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockUserService.getTeamUsers.and.returnValue(of([mockUsers[0]]) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockTeamMembershipService.getTeamMemberships.and.returnValue(
      of(mockTeamMemberships) as any
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockRoleService.getRoles.and.returnValue(of(mockRoles) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockUserService.addUserToTeam.and.returnValue(of({}) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockUserService.removeUserFromTeam.and.returnValue(of({}) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockTeamMembershipService.updateTeamMembership.and.returnValue(
      of({}) as any
    );

    TestBed.configureTestingModule({
      declarations: [AddRemoveUsersDialogComponent],
      imports: [HttpClientTestingModule],
      providers: [
        { provide: MatDialogRef, useValue: mockDialogRef },
        { provide: UserService, useValue: mockUserService },
        { provide: TeamService, useValue: mockTeamService },
        {
          provide: TeamMembershipService,
          useValue: mockTeamMembershipService,
        },
        { provide: TeamRolesService, useValue: mockRoleService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AddRemoveUsersDialogComponent);
    component = fixture.componentInstance;

    // Mock the MatSort and MatPaginator manually
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component.sort = { sort: jasmine.createSpy('sort') } as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component.paginator = {} as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component.searchBox = {
      nativeElement: { focus: jasmine.createSpy('focus') },
    } as any;

    fixture.detectChanges();
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with correct properties', () => {
      expect(component.displayedUserColumns).toEqual(['name', 'id']);
      expect(component.displayedTeamColumns).toEqual([
        'name',
        'teamMembership',
        'user',
      ]);
      expect(component.defaultPageSize).toBe(7);
      expect(component.isLoading).toBe(false);
      expect(component.isBusy).toBe(false);
      expect(component.filterString).toBe('');
    });

    it('should disable dialog close', () => {
      expect(mockDialogRef.disableClose).toBe(true);
    });

    it('should initialize data sources', () => {
      expect(component.userDataSource).toBeDefined();
      expect(component.teamUserDataSource).toBeDefined();
    });

    it('should sort by name ascending on init', () => {
      component.ngOnInit();
      expect(component.sort.sort).toHaveBeenCalledWith(
        jasmine.objectContaining({ id: 'name', start: 'asc' })
      );
    });

    it('should set userDataSource sort', () => {
      component.ngOnInit();
      expect(component.userDataSource.sort).toBe(component.sort);
    });

    it('should initialize pageEvent', () => {
      component.ngOnInit();
      expect(component.pageEvent).toBeDefined();
      expect(component.pageEvent.pageIndex).toBe(0);
      expect(component.pageEvent.pageSize).toBe(7);
    });

    it('should load roles and add None option', (done) => {
      component.ngOnInit();

      setTimeout(() => {
        expect(mockRoleService.getRoles).toHaveBeenCalled();
        expect(component.roles.length).toBe(3); // 2 mock roles + None
        expect(component.roles[0].name).toBe('None');
        expect(component.roles[0].id).toBe('');
        done();
      }, 0);
    });
  });

  describe('applyFilter', () => {
    beforeEach(() => {
      component.userDataSource.data = mockUsers;
      component.pageEvent = new PageEvent();
      component.pageEvent.pageIndex = 5;
    });

    it('should set filterString', () => {
      component.applyFilter('test');
      expect(component.filterString).toBe('test');
    });

    it('should apply lowercase filter to userDataSource', () => {
      component.applyFilter('TEST USER');
      expect(component.userDataSource.filter).toBe('test user');
    });

    it('should reset pageIndex to 0', () => {
      component.applyFilter('test');
      expect(component.pageEvent.pageIndex).toBe(0);
    });

    it('should handle empty filter string', () => {
      component.applyFilter('');
      expect(component.filterString).toBe('');
      expect(component.userDataSource.filter).toBe('');
    });
  });

  describe('clearFilter', () => {
    it('should call applyFilter with empty string', () => {
      spyOn(component, 'applyFilter');
      component.clearFilter();
      expect(component.applyFilter).toHaveBeenCalledWith('');
    });
  });

  describe('loadTeam', () => {
    it('should set team property', () => {
      component.loadTeam(mockTeam);
      expect(component.team).toBe(mockTeam);
    });

    it('should set isLoading to true', () => {
      component.isLoading = false;
      component.loadTeam(mockTeam);
      expect(component.isLoading).toBe(true);
    });

    it('should call getUsers from UserService', (done) => {
      component.loadTeam(mockTeam);

      setTimeout(() => {
        expect(mockUserService.getUsers).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should call getTeamUsers with team id', (done) => {
      component.loadTeam(mockTeam);

      setTimeout(() => {
        expect(mockUserService.getTeamUsers).toHaveBeenCalledWith('team-1');
        done();
      }, 0);
    });

    it('should load team memberships for team users', (done) => {
      component.loadTeam(mockTeam);

      setTimeout(() => {
        expect(
          mockTeamMembershipService.getTeamMemberships
        ).toHaveBeenCalledWith('user-1', 'view-1');
        done();
      }, 50);
    });

    it('should set isLoading to false after load', (done) => {
      component.loadTeam(mockTeam);

      setTimeout(() => {
        expect(component.isLoading).toBe(false);
        done();
      }, 50);
    });

    it('should handle empty team users', (done) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockUserService.getTeamUsers.and.returnValue(of([]) as any);

      component.loadTeam(mockTeam);

      setTimeout(() => {
        expect(component.teamUserDataSource.data.length).toBe(0);
        expect(component.isLoading).toBe(false);
        done();
      }, 0);
    });
  });

  describe('done', () => {
    it('should close dialog with teamUsers data', () => {
      const mockTeamUsers = [
        new TeamUser('Alice', mockUsers[0], mockTeamMemberships[0]),
      ];
      component.teamUserDataSource.data = mockTeamUsers;

      component.done();

      expect(mockDialogRef.close).toHaveBeenCalledWith({
        teamUsers: mockTeamUsers,
      });
    });
  });

  describe('addUserToTeam', () => {
    beforeEach(() => {
      component.team = mockTeam;
      component.teamUserDataSource.data = [];
      component.userDataSource.data = mockUsers.slice(0);
    });

    it('should not add user if isBusy is true', () => {
      component.isBusy = true;
      component.addUserToTeam(mockUsers[0]);
      expect(mockUserService.addUserToTeam).not.toHaveBeenCalled();
    });

    it('should not add user if already in team', () => {
      const teamUser = new TeamUser(
        'Alice',
        mockUsers[0],
        mockTeamMemberships[0]
      );
      component.teamUserDataSource.data = [teamUser];

      component.addUserToTeam(mockUsers[0]);

      expect(mockUserService.addUserToTeam).not.toHaveBeenCalled();
    });

    it('should set isBusy to true when adding', () => {
      component.isBusy = false;
      component.addUserToTeam(mockUsers[0]);
      expect(component.isBusy).toBe(true);
    });

    it('should call addUserToTeam from UserService', (done) => {
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(mockUserService.addUserToTeam).toHaveBeenCalledWith(
          'team-1',
          'user-1'
        );
        done();
      }, 0);
    });

    it('should get team memberships after adding', (done) => {
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(
          mockTeamMembershipService.getTeamMemberships
        ).toHaveBeenCalledWith('user-1', 'view-1');
        done();
      }, 50);
    });

    it('should add user to teamUserDataSource', (done) => {
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(component.teamUserDataSource.data.length).toBe(1);
        expect(component.teamUserDataSource.data[0].user.id).toBe('user-1');
        done();
      }, 50);
    });

    it('should remove user from userDataSource', (done) => {
      const initialLength = component.userDataSource.data.length;
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(component.userDataSource.data.length).toBe(initialLength - 1);
        expect(
          component.userDataSource.data.find((u) => u.id === 'user-1')
        ).toBeUndefined();
        done();
      }, 50);
    });

    it('should clear filter after adding', (done) => {
      spyOn(component, 'applyFilter');
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(component.applyFilter).toHaveBeenCalledWith('');
        done();
      }, 50);
    });

    it('should focus search box after adding', (done) => {
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(component.searchBox.nativeElement.focus).toHaveBeenCalled();
        done();
      }, 50);
    });

    it('should set isBusy to false after completion', (done) => {
      component.addUserToTeam(mockUsers[0]);

      setTimeout(() => {
        expect(component.isBusy).toBe(false);
        done();
      }, 50);
    });
  });

  describe('removeUserFromTeam', () => {
    let teamUser: TeamUser;

    beforeEach(() => {
      component.team = mockTeam;
      teamUser = new TeamUser('Alice', mockUsers[0], mockTeamMemberships[0]);
      component.teamUserDataSource.data = [teamUser];
      component.userDataSource.data = [mockUsers[1], mockUsers[2]];
    });

    it('should not remove user if isBusy is true', () => {
      component.isBusy = true;
      component.removeUserFromTeam(teamUser);
      expect(mockUserService.removeUserFromTeam).not.toHaveBeenCalled();
    });

    it('should not remove user if not in team', () => {
      const nonTeamUser = new TeamUser(
        'Bob',
        mockUsers[1],
        mockTeamMemberships[0]
      );
      component.teamUserDataSource.data = [];

      component.removeUserFromTeam(nonTeamUser);

      expect(mockUserService.removeUserFromTeam).not.toHaveBeenCalled();
    });

    it('should set isBusy to true when removing', () => {
      component.isBusy = false;
      component.removeUserFromTeam(teamUser);
      expect(component.isBusy).toBe(true);
    });

    it('should call removeUserFromTeam from UserService', (done) => {
      component.removeUserFromTeam(teamUser);

      setTimeout(() => {
        expect(mockUserService.removeUserFromTeam).toHaveBeenCalledWith(
          'team-1',
          'user-1'
        );
        done();
      }, 0);
    });

    it('should remove user from teamUserDataSource', (done) => {
      component.removeUserFromTeam(teamUser);

      setTimeout(() => {
        expect(component.teamUserDataSource.data.length).toBe(0);
        done();
      }, 0);
    });

    it('should add user back to userDataSource', (done) => {
      const initialLength = component.userDataSource.data.length;
      component.removeUserFromTeam(teamUser);

      setTimeout(() => {
        expect(component.userDataSource.data.length).toBe(initialLength + 1);
        expect(
          component.userDataSource.data.find((u) => u.id === 'user-1')
        ).toBeDefined();
        done();
      }, 0);
    });

    it('should clear filter after removing', (done) => {
      spyOn(component, 'applyFilter');
      component.removeUserFromTeam(teamUser);

      setTimeout(() => {
        expect(component.applyFilter).toHaveBeenCalledWith('');
        done();
      }, 0);
    });

    it('should focus search box after removing', (done) => {
      component.removeUserFromTeam(teamUser);

      setTimeout(() => {
        expect(component.searchBox.nativeElement.focus).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should set isBusy to false after completion', (done) => {
      component.removeUserFromTeam(teamUser);

      setTimeout(() => {
        expect(component.isBusy).toBe(false);
        done();
      }, 0);
    });
  });

  describe('updateMembership', () => {
    let teamUser: TeamUser;

    beforeEach(() => {
      teamUser = new TeamUser('Alice', mockUsers[0], mockTeamMemberships[0]);
    });

    it('should call updateTeamMembership from TeamMembershipService', () => {
      spyOn(console, 'log');
      component.updateMembership(teamUser);

      expect(
        mockTeamMembershipService.updateTeamMembership
      ).toHaveBeenCalledWith('membership-1', { roleId: 'role-1' });
    });

    it('should convert empty string roleId to null', () => {
      teamUser.teamMembership.roleId = '';
      component.updateMembership(teamUser);

      expect(
        mockTeamMembershipService.updateTeamMembership
      ).toHaveBeenCalledWith('membership-1', { roleId: null });
    });

    it('should log update message', () => {
      spyOn(console, 'log');
      component.updateMembership(teamUser);

      expect(console.log).toHaveBeenCalledWith(
        'Update Team Membership: Alice   role: role-1'
      );
    });

    it('should log completion message', (done) => {
      spyOn(console, 'log');
      component.updateMembership(teamUser);

      setTimeout(() => {
        expect(console.log).toHaveBeenCalledWith('Update complete');
        done();
      }, 0);
    });
  });

  describe('compare', () => {
    it('should return 0 when a is null', () => {
      expect(component.compare(null, 'test', true)).toBe(0);
    });

    it('should return 0 when b is null', () => {
      expect(component.compare('test', null, true)).toBe(0);
    });

    it('should return -1 for ascending when a < b', () => {
      expect(component.compare('apple', 'banana', true)).toBe(-1);
    });

    it('should return 1 for ascending when a > b', () => {
      expect(component.compare('banana', 'apple', true)).toBe(1);
    });

    it('should return 1 for descending when a < b', () => {
      expect(component.compare('apple', 'banana', false)).toBe(1);
    });

    it('should return -1 for descending when a > b', () => {
      expect(component.compare('banana', 'apple', false)).toBe(-1);
    });

    it('should be case insensitive', () => {
      expect(component.compare('APPLE', 'banana', true)).toBe(-1);
      expect(component.compare('BANANA', 'apple', true)).toBe(1);
    });
  });

  describe('uploadUsers', () => {
    it('should alert if file is not CSV', () => {
      spyOn(window, 'alert');
      const files = [{ name: 'test.txt' }] as unknown as FileList;

      component.uploadUsers(files);

      expect(window.alert).toHaveBeenCalledWith('Please upload a csv file');
    });

    it('should accept CSV file', () => {
      spyOn(window, 'alert');
      const files = [{ name: 'test.csv' }] as unknown as FileList;

      component.uploadUsers(files);

      expect(window.alert).not.toHaveBeenCalled();
    });
  });
});
