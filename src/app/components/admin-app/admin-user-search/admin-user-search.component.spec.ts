// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import {
  ComponentFixture,
  TestBed,
  waitForAsync,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import { AdminUserSearchComponent } from './admin-user-search.component';
import { UserService } from '../../../generated/player-api/api/user.service';
import { RolesService } from '../../../services/roles/roles.service';
import { DialogService } from '../../../services/dialog/dialog.service';
import { UserPermissionsService } from '../../../services/permissions/user-permissions.service';
import { MatLegacyPaginator as MatPaginator } from '@angular/material/legacy-paginator';
import { MatSort } from '@angular/material/sort';
import { of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { User, Role } from '../../../generated/player-api';

describe('AdminUserSearchComponent', () => {
  let component: AdminUserSearchComponent;
  let fixture: ComponentFixture<AdminUserSearchComponent>;
  let mockUserService: jasmine.SpyObj<UserService>;
  let mockRolesService: jasmine.SpyObj<RolesService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;

  const mockRoles: Role[] = [
    {
      id: 'role-1',
      name: 'Administrator',
    } as Role,
    {
      id: 'role-2',
      name: 'User',
    } as Role,
  ];

  const mockUsers: User[] = [
    {
      id: 'user-1',
      name: 'Alice Smith',
      roleId: 'role-1',
      permissions: [
        { key: 'ViewViews', name: 'ViewViews' },
        { key: 'ManageViews', name: 'ManageViews' },
      ],
    } as User,
    {
      id: 'user-2',
      name: 'Bob Jones',
      roleId: 'role-2',
      permissions: [{ key: 'ViewViews', name: 'ViewViews' }],
    } as User,
  ];

  beforeEach(waitForAsync(() => {
    mockUserService = jasmine.createSpyObj('UserService', [
      'getUsers',
      'deleteUser',
    ]);
    mockUserService.getUsers.and.returnValue(of(mockUsers) as any);
    mockUserService.deleteUser.and.returnValue(of(null) as any);

    mockRolesService = jasmine.createSpyObj('RolesService', ['getRoles']);
    mockRolesService.getRoles.and.returnValue(of(mockRoles) as any);

    mockDialogService = jasmine.createSpyObj('DialogService', ['confirm']);
    mockDialogService.confirm.and.returnValue(of({ confirm: true }) as any);

    mockUserPermissionsService = jasmine.createSpyObj(
      'UserPermissionsService',
      ['hasPermission']
    );
    mockUserPermissionsService.hasPermission.and.returnValue(of(true) as any);

    TestBed.configureTestingModule({
      declarations: [AdminUserSearchComponent],
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: RolesService, useValue: mockRolesService },
        { provide: DialogService, useValue: mockDialogService },
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(AdminUserSearchComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Properties', () => {
    it('should define displayed columns', () => {
      createComponent();

      expect(component.displayedColumns).toEqual([
        'name',
        'roleName',
        'actions',
      ]);
    });

    it('should have editUserText property', () => {
      createComponent();

      expect(component.editUserText).toBe('Edit User');
    });

    it('should have defaultPageSize of 10', () => {
      createComponent();

      expect(component.defaultPageSize).toBe(10);
    });
  });

  describe('permissionsString', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should format permissions as comma-separated keys', () => {
      const permissions = [
        { key: 'ViewViews', name: 'ViewViews' },
        { key: 'ManageViews', name: 'ManageViews' },
      ];

      const result = component.permissionsString(permissions);

      expect(result).toBe('ViewViews, ManageViews');
    });

    it('should truncate long permission strings', () => {
      const permissions = [
        { key: 'Permission1', name: 'Permission1' },
        { key: 'Permission2', name: 'Permission2' },
        { key: 'Permission3', name: 'Permission3' },
        { key: 'Permission4', name: 'Permission4' },
        { key: 'Permission5', name: 'Permission5' },
      ];

      const result = component.permissionsString(permissions);

      expect(result.length).toBeLessThanOrEqual(54); // 50 + ' ...'
      expect(result).toContain('...');
    });

    it('should return empty string for empty permissions array', () => {
      const result = component.permissionsString([]);

      expect(result).toBe('');
    });
  });

  describe('applyFilter', () => {
    beforeEach(() => {
      createComponent();
      component.pageEvent = { pageIndex: 0, pageSize: 10 } as any;
    });

    it('should set filterString', () => {
      component.applyFilter('Alice');

      expect(component.filterString).toBe('Alice');
    });

    it('should convert filter to lowercase', () => {
      component.applyFilter('ALICE');

      expect(component.userDataSource.filter).toBe('alice');
    });

    it('should reset page index to 0', () => {
      component.pageEvent.pageIndex = 3;

      component.applyFilter('Alice');

      expect(component.pageEvent.pageIndex).toBe(0);
    });

    it('should apply filter to data source', () => {
      component.applyFilter('Alice');

      expect(component.userDataSource.filter).toBe('alice');
    });
  });

  describe('clearFilter', () => {
    beforeEach(() => {
      createComponent();
      component.pageEvent = { pageIndex: 0, pageSize: 10 } as any;
    });

    it('should clear filter string', () => {
      component.filterString = 'Alice';

      component.clearFilter();

      expect(component.filterString).toBe('');
    });

    it('should clear data source filter', () => {
      component.userDataSource.filter = 'alice';

      component.clearFilter();

      expect(component.userDataSource.filter).toBe('');
    });
  });

  describe('refreshUsers', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should clear userToEdit', () => {
      component.userToEdit = mockUsers[0];

      component.refreshUsers();

      expect(component.userToEdit).toBeUndefined();
    });

    it('should set isLoading true when refreshing', () => {
      mockUserService.getUsers.and.returnValue(
        of(mockUsers).pipe(delay(10)) as any
      );

      component.refreshUsers();

      expect(component.isLoading).toBe(true);
    });

    it('should call getUsers API', () => {
      mockUserService.getUsers.calls.reset();

      component.refreshUsers();

      expect(mockUserService.getUsers).toHaveBeenCalled();
    });

    it('should update data source with users', (done) => {
      const newUsers = [mockUsers[0]];
      mockUserService.getUsers.and.returnValue(of(newUsers) as any);

      component.refreshUsers();

      setTimeout(() => {
        expect(component.userDataSource.data).toEqual(newUsers);
        done();
      }, 100);
    });

    it('should set isLoading false after users load', (done) => {
      component.refreshUsers();

      setTimeout(() => {
        expect(component.isLoading).toBe(false);
        done();
      }, 100);
    });
  });

  describe('deleteUser', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should open confirmation dialog', () => {
      component.deleteUser(mockUsers[0]);

      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Delete User',
        'Are you sure you want to delete user "Alice Smith"?'
      );
    });

    it('should use user ID when name is null', () => {
      const userWithoutName = { ...mockUsers[0], name: null };

      component.deleteUser(userWithoutName);

      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Delete User',
        `Are you sure you want to delete user "${userWithoutName.id}"?`
      );
    });

    it('should call deleteUser API when confirmed', (done) => {
      mockUserService.deleteUser.calls.reset();

      component.deleteUser(mockUsers[0]);

      setTimeout(() => {
        expect(mockUserService.deleteUser).toHaveBeenCalledWith(
          mockUsers[0].id
        );
        done();
      }, 100);
    });

    it('should not call deleteUser API when cancelled', (done) => {
      mockDialogService.confirm.and.returnValue(of({ confirm: false }) as any);
      mockUserService.deleteUser.calls.reset();

      component.deleteUser(mockUsers[0]);

      setTimeout(() => {
        expect(mockUserService.deleteUser).not.toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should refresh users after successful deletion', (done) => {
      mockUserService.getUsers.calls.reset();

      component.deleteUser(mockUsers[0]);

      setTimeout(() => {
        expect(mockUserService.getUsers).toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should handle deletion error', (done) => {
      mockUserService.deleteUser.and.returnValue(
        throwError(() => new Error('Delete failed')) as any
      );
      spyOn(console, 'error');

      component.deleteUser(mockUsers[0]);

      setTimeout(() => {
        expect(console.error).toHaveBeenCalledWith(
          'Error deleting user:',
          jasmine.any(Error)
        );
        done();
      }, 100);
    });
  });
});
