// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync, fakeAsync, tick } from '@angular/core/testing';
import { AdminViewEditComponent } from './admin-view-edit.component';
import { ViewService } from '../../../../generated/player-api/api/view.service';
import { TeamService } from '../../../../generated/player-api/api/team.service';
import { UserService } from '../../../../generated/player-api/api/user.service';
import { FileService } from '../../../../generated/player-api/api/file.service';
import { ApplicationService } from '../../../../generated/player-api/api/application.service';
import { DialogService } from '../../../../services/dialog/dialog.service';
import { TeamPermissionsService } from '../../../../services/permissions/team-permissions.service';
import { TeamRolesService } from '../../../../services/roles/team-roles.service';
import { Clipboard } from '@angular/cdk/clipboard';
import { NgZone } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import {
  View,
  Team,
  User,
  TeamPermissionModel,
  TeamRole,
} from '../../../../generated/player-api';

describe('AdminViewEditComponent', () => {
  let component: AdminViewEditComponent;
  let fixture: ComponentFixture<AdminViewEditComponent>;
  let mockViewService: jasmine.SpyObj<ViewService>;
  let mockTeamService: jasmine.SpyObj<TeamService>;
  let mockUserService: jasmine.SpyObj<UserService>;
  let mockFileService: jasmine.SpyObj<FileService>;
  let mockApplicationService: jasmine.SpyObj<ApplicationService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockTeamPermissionsService: jasmine.SpyObj<TeamPermissionsService>;
  let mockTeamRolesService: jasmine.SpyObj<TeamRolesService>;
  let mockClipboard: jasmine.SpyObj<Clipboard>;
  let mockNgZone: NgZone;

  const mockTeamPermissions: TeamPermissionModel[] = [
    {
      id: 'perm-1',
      name: 'ViewTeam',
      description: 'View team',
    } as TeamPermissionModel,
  ];

  const mockTeamRoles: TeamRole[] = [
    {
      id: 'role-1',
      name: 'Team Admin',
      permissions: mockTeamPermissions,
    } as TeamRole,
  ];

  beforeEach(waitForAsync(() => {
    mockViewService = jasmine.createSpyObj('ViewService', ['updateView']);
    mockViewService.updateView.and.returnValue(of({} as View) as any);

    mockTeamService = jasmine.createSpyObj('TeamService', ['getViewTeams']);
    mockTeamService.getViewTeams.and.returnValue(of([]) as any);

    mockUserService = jasmine.createSpyObj('UserService', ['getTeamUsers']);
    mockUserService.getTeamUsers.and.returnValue(of([]) as any);

    mockFileService = jasmine.createSpyObj('FileService', ['getViewFiles']);
    mockFileService.getViewFiles.and.returnValue(of([]) as any);

    mockApplicationService = jasmine.createSpyObj('ApplicationService', [
      'getApplicationTemplates',
    ]);
    mockApplicationService.getApplicationTemplates.and.returnValue(of([]) as any);

    mockDialogService = jasmine.createSpyObj('DialogService', ['confirm']);
    mockDialogService.confirm.and.returnValue(of({ confirm: false }));

    mockTeamPermissionsService = jasmine.createSpyObj('TeamPermissionsService', [
      'load',
    ]);
    mockTeamPermissionsService.load.and.returnValue(of(mockTeamPermissions));

    mockTeamRolesService = jasmine.createSpyObj('TeamRolesService', ['getRoles']);
    mockTeamRolesService.getRoles.and.returnValue(of(mockTeamRoles));

    mockClipboard = jasmine.createSpyObj('Clipboard', ['copy']);

    mockNgZone = new NgZone({ enableLongStackTrace: false });

    TestBed.configureTestingModule({
      declarations: [AdminViewEditComponent],
      providers: [
        { provide: ViewService, useValue: mockViewService },
        { provide: TeamService, useValue: mockTeamService },
        { provide: UserService, useValue: mockUserService },
        { provide: FileService, useValue: mockFileService },
        { provide: ApplicationService, useValue: mockApplicationService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: TeamPermissionsService, useValue: mockTeamPermissionsService },
        { provide: TeamRolesService, useValue: mockTeamRolesService },
        { provide: Clipboard, useValue: mockClipboard },
        { provide: NgZone, useValue: mockNgZone },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(AdminViewEditComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Team permissions and roles loading', () => {
    it('should load team permissions on initialization', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      expect(mockTeamPermissionsService.load).toHaveBeenCalled();
    }));

    it('should load team roles on initialization', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      expect(mockTeamRolesService.getRoles).toHaveBeenCalled();
    }));

    it('should load team permissions and roles in parallel using forkJoin', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      // Both should be called
      expect(mockTeamPermissionsService.load).toHaveBeenCalled();
      expect(mockTeamRolesService.getRoles).toHaveBeenCalled();
    }));
  });

  describe('Initialization', () => {
    it('should initialize with isLoadingTeams as false', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      expect(component.isLoadingTeams).toBe(false);
    }));

    it('should initialize with undefined view', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      expect(component.view).toBeUndefined();
    }));

    it('should initialize with empty teams array', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      expect(component.teams).toEqual([]);
    }));

    it('should initialize viewStates from ViewStatus enum', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      expect(component.viewStates).toBeDefined();
      expect(component.viewStates.length).toBeGreaterThan(0);
    }));
  });

  describe('View management', () => {
    it('should set view and populate form controls', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      const mockView: View = {
        id: 'view-1',
        name: 'Test View',
        description: 'Test Description',
        status: 'Active',
      } as View;

      component.setView(mockView);

      expect(component.view).toEqual(mockView);
      expect(component.viewNameFormControl.value).toBe('Test View');
      expect(component.descriptionFormControl.value).toBe('Test Description');
    }));

    it('should initialize empty view when setView is called with null', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.setView(null);

      expect(component.view).toEqual({});
      expect(component.viewNameFormControl.value).toBe('');
      expect(component.descriptionFormControl.value).toBe('');
    }));
  });

  describe('Stepper management', () => {
    it('should reset stepper to index 0', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.stepper = { selectedIndex: 2 } as any;

      component.resetStepper();

      expect(component.stepper.selectedIndex).toBe(0);
    }));

    it('should not error when resetting stepper if stepper is undefined', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.stepper = undefined;

      expect(() => component.resetStepper()).not.toThrow();
    }));
  });

  describe('Form controls', () => {
    it('should validate view name as required', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.viewNameFormControl.setValue('');

      expect(component.viewNameFormControl.hasError('required')).toBe(true);
    }));

    it('should validate view name minimum length', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.viewNameFormControl.setValue('ab');

      expect(component.viewNameFormControl.hasError('minlength')).toBe(true);
    }));

    it('should accept valid view name', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.viewNameFormControl.setValue('Valid View Name');

      expect(component.viewNameFormControl.valid).toBe(true);
    }));

    it('should validate description as required', fakeAsync(() => {
      createComponent();
      fixture.detectChanges();
      tick();

      component.descriptionFormControl.setValue('');

      expect(component.descriptionFormControl.hasError('required')).toBe(true);
    }));
  });
});
