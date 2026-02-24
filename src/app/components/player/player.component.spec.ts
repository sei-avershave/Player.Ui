// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { PlayerComponent } from './player.component';
import { ViewsService } from '../../services/views/views.service';
import { ViewService } from '../../generated/player-api/api/view.service';
import { TeamService } from '../../generated/player-api/api/team.service';
import { LoggedInUserService } from '../../services/logged-in-user/logged-in-user.service';
import { UserPermissionsService } from '../../services/permissions/user-permissions.service';
import { SystemMessageService } from '../../services/system-message/system-message.service';
import { ComnSettingsService, ComnAuthQuery } from '@cmusei/crucible-common';
import { MatLegacyDialog as MatDialog } from '@angular/material/legacy-dialog';
import { Router } from '@angular/router';
import { RouterQuery } from '@datorama/akita-ng-router-store';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { View, Team, TeamPermissionsClaim, User } from '../../generated/player-api';

describe('PlayerComponent', () => {
  let component: PlayerComponent;
  let fixture: ComponentFixture<PlayerComponent>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockRouterQuery: jasmine.SpyObj<RouterQuery>;
  let mockViewsService: jasmine.SpyObj<ViewsService>;
  let mockViewService: jasmine.SpyObj<ViewService>;
  let mockTeamService: jasmine.SpyObj<TeamService>;
  let mockLoggedInUserService: jasmine.SpyObj<LoggedInUserService>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockSystemMessageService: jasmine.SpyObj<SystemMessageService>;
  let mockComnSettingsService: jasmine.SpyObj<ComnSettingsService>;
  let mockComnAuthQuery: jasmine.SpyObj<ComnAuthQuery>;
  let mockDialog: jasmine.SpyObj<MatDialog>;
  let paramsSubject: BehaviorSubject<any>;
  let userSubject: BehaviorSubject<any>;
  let themeSubject: BehaviorSubject<any>;

  const mockView: View = {
    id: 'view-1',
    name: 'Test View',
    status: 'Active',
  } as View;

  const mockTeam: Team = {
    id: 'team-1',
    name: 'Test Team',
    viewId: 'view-1',
    isMember: true,
    isPrimary: true,
  } as Team;

  const mockUser: User = {
    id: 'user-1',
    name: 'Test User',
    profile: { sub: 'user-sub-1' },
  } as User;

  const mockPermissionsClaims: TeamPermissionsClaim[] = [
    {
      teamId: 'team-1',
      permissions: ['ViewTeam', 'ManageTeam'],
    } as TeamPermissionsClaim,
  ];

  beforeEach(waitForAsync(() => {
    // Create behavior subjects for observables
    paramsSubject = new BehaviorSubject<any>({ viewId: 'view-1', teamId: 'team-1' });
    userSubject = new BehaviorSubject<any>(mockUser);
    themeSubject = new BehaviorSubject<any>({ name: 'dark' });

    // Create mock services
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    mockRouterQuery = jasmine.createSpyObj('RouterQuery', ['selectParams', 'select', 'getParams']);
    mockRouterQuery.selectParams.and.returnValue(paramsSubject.asObservable());
    mockRouterQuery.select.and.returnValue(of({
      state: { params: { id: 'view-1' } },
      navigationId: 1
    } as any));
    mockRouterQuery.getParams.and.returnValue('view-1');

    mockViewsService = jasmine.createSpyObj('ViewsService', ['setPrimaryTeamId']);
    mockViewsService.setPrimaryTeamId.and.returnValue(of(null));

    mockViewService = jasmine.createSpyObj('ViewService', ['getView']);
    mockViewService.getView.and.returnValue(of(mockView) as any);

    mockTeamService = jasmine.createSpyObj('TeamService', ['getMyViewTeams']);
    mockTeamService.getMyViewTeams.and.returnValue(of([mockTeam]) as any);

    mockLoggedInUserService = jasmine.createSpyObj('LoggedInUserService', ['getUserFromId']);
    Object.defineProperty(mockLoggedInUserService, 'loggedInUser$', {
      get: () => userSubject.asObservable(),
    });

    mockUserPermissionsService = jasmine.createSpyObj('UserPermissionsService', [
      'loadTeamPermissions',
    ]);
    mockUserPermissionsService.loadTeamPermissions.and.returnValue(
      of(mockPermissionsClaims)
    );

    mockSystemMessageService = jasmine.createSpyObj('SystemMessageService', [
      'displayMessage',
    ]);

    mockComnSettingsService = {
      settings: { AppTopBarHexColor: '#4c7aa2', AppTitle: 'Test App' }
    } as any;

    mockComnAuthQuery = jasmine.createSpyObj('ComnAuthQuery', ['getUser']);
    Object.defineProperty(mockComnAuthQuery, 'userTheme$', {
      get: () => themeSubject.asObservable(),
    });

    mockDialog = jasmine.createSpyObj('MatDialog', ['open']);

    // Clear localStorage before each test
    localStorage.clear();

    TestBed.configureTestingModule({
      declarations: [PlayerComponent],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: RouterQuery, useValue: mockRouterQuery },
        { provide: ViewsService, useValue: mockViewsService },
        { provide: ViewService, useValue: mockViewService },
        { provide: TeamService, useValue: mockTeamService },
        { provide: LoggedInUserService, useValue: mockLoggedInUserService },
        { provide: UserPermissionsService, useValue: mockUserPermissionsService },
        { provide: SystemMessageService, useValue: mockSystemMessageService },
        { provide: ComnSettingsService, useValue: mockComnSettingsService },
        { provide: ComnAuthQuery, useValue: mockComnAuthQuery },
        { provide: MatDialog, useValue: mockDialog },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(PlayerComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Data loading', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should load view from route params', (done) => {
      fixture.detectChanges();

      component.data$.subscribe((data) => {
        expect(mockViewService.getView).toHaveBeenCalledWith('view-1');
        expect(data.view).toEqual(mockView);
        done();
      });
    });

    it('should load teams from route params', (done) => {
      fixture.detectChanges();

      component.data$.subscribe((data) => {
        expect(mockTeamService.getMyViewTeams).toHaveBeenCalledWith('view-1');
        expect(data.team).toEqual(mockTeam);
        done();
      });
    });

    it('should set viewId and teamId from route params', (done) => {
      fixture.detectChanges();

      component.data$.subscribe(() => {
        expect(component.viewId).toBe('view-1');
        expect(component.teamId).toBe('team-1');
        done();
      });
    });
  });

  describe('Team permissions loading', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should load team permissions on initialization', () => {
      fixture.detectChanges();

      expect(mockUserPermissionsService.loadTeamPermissions).toHaveBeenCalledWith(
        null,
        'team-1',
        true
      );
    });

    it('should call loadTeamPermissions with null viewId parameter', () => {
      fixture.detectChanges();

      const calls = mockUserPermissionsService.loadTeamPermissions.calls.mostRecent();
      expect(calls.args[0]).toBeNull();
    });

    it('should call loadTeamPermissions with includeAllViewTeams=true', () => {
      fixture.detectChanges();

      const calls = mockUserPermissionsService.loadTeamPermissions.calls.mostRecent();
      expect(calls.args[2]).toBe(true);
    });
  });

  describe('Primary team identification', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should identify primary team from loaded teams', (done) => {
      fixture.detectChanges();

      component.data$.subscribe((data) => {
        expect(data.team).toBeDefined();
        expect(data.team.isPrimary).toBe(true);
        expect(data.team.id).toBe('team-1');
        done();
      });
    });

    it('should filter teams to only show member teams', (done) => {
      const nonMemberTeam = {
        ...mockTeam,
        id: 'team-3',
        isMember: false,
        isPrimary: false,
      } as Team;
      mockTeamService.getMyViewTeams.and.returnValue(
        of([mockTeam, nonMemberTeam]) as any
      );

      fixture.detectChanges();

      component.data$.subscribe((data) => {
        expect(data.teams.length).toBe(1);
        expect(data.teams[0].id).toBe('team-1');
        expect(data.teams.every((t: any) => t.isMember)).toBe(true);
        done();
      });
    });
  });

  describe('UI state management', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should save UI state to localStorage', (done) => {
      component.data$.subscribe(() => {
        component.updateUIState(250, true, false);

        const savedState = JSON.parse(localStorage.getItem('team-1'));
        expect(savedState).toEqual({
          width: 250,
          opened: true,
          mini: false,
        });
        done();
      });
    });

    it('should update existing UI state in localStorage', (done) => {
      component.data$.subscribe(() => {
        // Set initial state
        component.updateUIState(250, true, false);

        // Update width only
        component.updateUIState(300);

        const savedState = JSON.parse(localStorage.getItem('team-1'));
        expect(savedState.width).toBe(300);
        expect(savedState.opened).toBe(true);
        expect(savedState.mini).toBe(false);
        done();
      });
    });

    it('should restore UI state from localStorage', (done) => {
      component.data$.subscribe(() => {
        // Save state
        localStorage.setItem(
          'team-1',
          JSON.stringify({ width: 300, opened: false, mini: true })
        );

        // Restore state
        component.restoreUIState();

        expect(component.sidenavWidth).toBe(300);
        expect(component.openedSubject.getValue()).toBe(false);
        expect(component.miniSubject.getValue()).toBe(true);
        done();
      });
    });

    it('should not restore UI state if teamId is not set', () => {
      component.teamId = null;
      component.restoreUIState();

      // Should not throw error and should not restore any state
      expect(component.sidenavWidth).toBeUndefined();
    });

    it('should not restore UI state if no saved state exists', (done) => {
      component.data$.subscribe(() => {
        const originalWidth = component.sidenavWidth;
        const originalOpened = component.openedSubject.getValue();
        const originalMini = component.miniSubject.getValue();

        // Restore with no saved state
        component.restoreUIState();

        // Values should remain unchanged
        expect(component.sidenavWidth).toBe(originalWidth);
        expect(component.openedSubject.getValue()).toBe(originalOpened);
        expect(component.miniSubject.getValue()).toBe(originalMini);
        done();
      });
    });
  });

  describe('Sidenav state management', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should initialize with opened sidenav', (done) => {
      component.opened$.subscribe((opened) => {
        expect(opened).toBe(true);
        done();
      });
    });

    it('should initialize with non-mini sidenav', (done) => {
      component.mini$.subscribe((mini) => {
        expect(mini).toBe(false);
        done();
      });
    });

    it('should update opened state', () => {
      component.openedSubject.next(false);

      expect(component.openedSubject.getValue()).toBe(false);
    });

    it('should update mini state', () => {
      component.miniSubject.next(true);

      expect(component.miniSubject.getValue()).toBe(true);
    });

    it('should set resize style when not in mini mode', () => {
      component.sidenavWidth = 300;
      component.miniSubject.next(false);

      component.setResizeStyle();

      expect(component.resizeStyle).toEqual({
        'min-width': '201px',
        'max-width': '33vw',
        width: '300px',
      });
    });

    it('should clear resize style when in mini mode', () => {
      component.miniSubject.next(true);

      component.setResizeStyle();

      expect(component.resizeStyle).toEqual({});
    });
  });

  describe('Theme and user observables', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should expose user observable', (done) => {
      component.user$.subscribe((user: any) => {
        expect(user).toBeDefined();
        expect(user.id).toBe('user-1');
        expect(user.name).toBe('Test User');
        done();
      });
    });

    it('should expose theme observable', (done) => {
      component.theme$.subscribe((theme: any) => {
        expect(theme).toBeDefined();
        done();
      });
    });

    it('should update when user changes', (done) => {
      const newUser = { id: 'user-2', name: 'New User', profile: { sub: 'user-sub-2' } } as User;
      userSubject.next(newUser);

      component.user$.subscribe((user: any) => {
        expect(user.id).toBe('user-2');
        expect(user.name).toBe('New User');
        done();
      });
    });
  });

  describe('Lifecycle hooks', () => {
    it('should complete unsubscribe$ subject on ngOnDestroy', () => {
      createComponent();
      spyOn(component['unsubscribe$'], 'next');
      spyOn(component['unsubscribe$'], 'complete');

      component.ngOnDestroy();

      expect(component['unsubscribe$'].next).toHaveBeenCalledWith(null);
      expect(component['unsubscribe$'].complete).toHaveBeenCalled();
    });
  });
});
