// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { DebugElement, NO_ERRORS_SCHEMA } from '@angular/core';
import { By } from '@angular/platform-browser';
import {
  ComnSettingsService,
  ComnAuthQuery,
} from '@cmusei/crucible-common';
import { RouterQuery } from '@datorama/akita-ng-router-store';
import { AdminAppComponent, Section } from './admin-app.component';
import { LoggedInUserService } from '../../services/logged-in-user/logged-in-user.service';
import { UserPermissionsService } from '../../services/permissions/user-permissions.service';
import { SystemPermission } from '../../generated/player-api';

describe('AdminAppComponent', () => {
  let component: AdminAppComponent;
  let fixture: ComponentFixture<AdminAppComponent>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockRouterQuery: jasmine.SpyObj<RouterQuery>;
  let mockSettingsService: jasmine.SpyObj<ComnSettingsService>;
  let mockAuthQuery: jasmine.SpyObj<ComnAuthQuery>;
  let mockLoggedInUserService: jasmine.SpyObj<LoggedInUserService>;
  let mockUserPermissionsService: {
    permissions$: BehaviorSubject<string[]>;
  };

  beforeEach(waitForAsync(() => {
    // Create mock services
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    mockRouterQuery = jasmine.createSpyObj('RouterQuery', ['selectQueryParams']);
    mockRouterQuery.selectQueryParams = jasmine.createSpy('selectQueryParams').and.returnValue(of(null));

    mockSettingsService = jasmine.createSpyObj('ComnSettingsService', [], {
      settings: {
        AppTopBarHexColor: '#4c7aa2',
        AppTopBarHexTextColor: '#FFFFFF',
      },
    });

    mockAuthQuery = jasmine.createSpyObj('ComnAuthQuery', [], {
      userTheme$: of('light-theme'),
    });

    mockLoggedInUserService = jasmine.createSpyObj('LoggedInUserService', ['setLoggedInUser']);

    // Create mock UserPermissionsService with BehaviorSubject
    mockUserPermissionsService = {
      permissions$: new BehaviorSubject<string[]>([]),
    };

    TestBed.configureTestingModule({
      declarations: [AdminAppComponent],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: RouterQuery, useValue: mockRouterQuery },
        { provide: ComnSettingsService, useValue: mockSettingsService },
        { provide: ComnAuthQuery, useValue: mockAuthQuery },
        { provide: LoggedInUserService, useValue: mockLoggedInUserService },
        { provide: UserPermissionsService, useValue: mockUserPermissionsService },
      ],
      schemas: [NO_ERRORS_SCHEMA], // Ignore child component errors
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AdminAppComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Navigation Section Visibility - System Permissions', () => {
    it('should show Views section when user has ViewViews permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewViews]);
      fixture.detectChanges();

      const viewsButton = getNavigationButton('Views');
      expect(viewsButton).toBeTruthy('Views button should be visible');
    });

    it('should hide Views section when user lacks ViewViews permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewUsers]);
      fixture.detectChanges();

      const viewsButton = getNavigationButton('Views');
      expect(viewsButton).toBeFalsy('Views button should not be visible');
    });

    it('should show Users section when user has ViewUsers permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewUsers]);
      fixture.detectChanges();

      const usersButton = getNavigationButton('Users');
      expect(usersButton).toBeTruthy('Users button should be visible');
    });

    it('should hide Users section when user lacks ViewUsers permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewViews]);
      fixture.detectChanges();

      const usersButton = getNavigationButton('Users');
      expect(usersButton).toBeFalsy('Users button should not be visible');
    });

    it('should show Application Templates section when user has ViewApplications permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewApplications]);
      fixture.detectChanges();

      const appTemplatesButton = getNavigationButton('Application Templates');
      expect(appTemplatesButton).toBeTruthy('Application Templates button should be visible');
    });

    it('should hide Application Templates section when user lacks ViewApplications permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewUsers]);
      fixture.detectChanges();

      const appTemplatesButton = getNavigationButton('Application Templates');
      expect(appTemplatesButton).toBeFalsy('Application Templates button should not be visible');
    });

    it('should show Roles section when user has ViewRoles permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewRoles]);
      fixture.detectChanges();

      const rolesButton = getNavigationButton('Roles');
      expect(rolesButton).toBeTruthy('Roles button should be visible');
    });

    it('should hide Roles section when user lacks ViewRoles permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewUsers]);
      fixture.detectChanges();

      const rolesButton = getNavigationButton('Roles');
      expect(rolesButton).toBeFalsy('Roles button should not be visible');
    });

    it('should show Subscriptions section when user has ViewWebhookSubscriptions permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewWebhookSubscriptions]);
      fixture.detectChanges();

      const subsButton = getNavigationButton('Subscriptions');
      expect(subsButton).toBeTruthy('Subscriptions button should be visible');
    });

    it('should hide Subscriptions section when user lacks ViewWebhookSubscriptions permission', () => {
      mockUserPermissionsService.permissions$.next([SystemPermission.ViewUsers]);
      fixture.detectChanges();

      const subsButton = getNavigationButton('Subscriptions');
      expect(subsButton).toBeFalsy('Subscriptions button should not be visible');
    });
  });

  describe('Navigation Section Visibility - Multiple Permissions', () => {
    it('should show all sections when user has all View* permissions', () => {
      mockUserPermissionsService.permissions$.next([
        SystemPermission.ViewViews,
        SystemPermission.ViewUsers,
        SystemPermission.ViewApplications,
        SystemPermission.ViewRoles,
        SystemPermission.ViewWebhookSubscriptions,
      ]);
      fixture.detectChanges();

      expect(getNavigationButton('Views')).toBeTruthy('Views should be visible');
      expect(getNavigationButton('Users')).toBeTruthy('Users should be visible');
      expect(getNavigationButton('Application Templates')).toBeTruthy('Application Templates should be visible');
      expect(getNavigationButton('Roles')).toBeTruthy('Roles should be visible');
      expect(getNavigationButton('Subscriptions')).toBeTruthy('Subscriptions should be visible');
    });

    it('should show only sections for which user has permissions', () => {
      mockUserPermissionsService.permissions$.next([
        SystemPermission.ViewViews,
        SystemPermission.ViewUsers,
      ]);
      fixture.detectChanges();

      expect(getNavigationButton('Views')).toBeTruthy('Views should be visible');
      expect(getNavigationButton('Users')).toBeTruthy('Users should be visible');
      expect(getNavigationButton('Application Templates')).toBeFalsy('Application Templates should not be visible');
      expect(getNavigationButton('Roles')).toBeFalsy('Roles should not be visible');
      expect(getNavigationButton('Subscriptions')).toBeFalsy('Subscriptions should not be visible');
    });

    it('should hide all sections when user has no View* permissions', () => {
      mockUserPermissionsService.permissions$.next([
        SystemPermission.CreateViews, // Not a View* permission
        SystemPermission.ManageUsers, // Not a View* permission
      ]);
      fixture.detectChanges();

      expect(getNavigationButton('Views')).toBeFalsy('Views should not be visible');
      expect(getNavigationButton('Users')).toBeFalsy('Users should not be visible');
      expect(getNavigationButton('Application Templates')).toBeFalsy('Application Templates should not be visible');
      expect(getNavigationButton('Roles')).toBeFalsy('Roles should not be visible');
      expect(getNavigationButton('Subscriptions')).toBeFalsy('Subscriptions should not be visible');
    });

    it('should hide all sections when user has no permissions at all', () => {
      mockUserPermissionsService.permissions$.next([]);
      fixture.detectChanges();

      expect(getNavigationButton('Views')).toBeFalsy('Views should not be visible');
      expect(getNavigationButton('Users')).toBeFalsy('Users should not be visible');
      expect(getNavigationButton('Application Templates')).toBeFalsy('Application Templates should not be visible');
      expect(getNavigationButton('Roles')).toBeFalsy('Roles should not be visible');
      expect(getNavigationButton('Subscriptions')).toBeFalsy('Subscriptions should not be visible');
    });
  });

  describe('Navigation Section Visibility - Permission Matrix', () => {
    const testCases = [
      { permission: SystemPermission.ViewViews, sectionName: 'Views' },
      { permission: SystemPermission.ViewUsers, sectionName: 'Users' },
      { permission: SystemPermission.ViewApplications, sectionName: 'Application Templates' },
      { permission: SystemPermission.ViewRoles, sectionName: 'Roles' },
      { permission: SystemPermission.ViewWebhookSubscriptions, sectionName: 'Subscriptions' },
    ];

    testCases.forEach(testCase => {
      it(`should show ${testCase.sectionName} section ONLY when user has ${testCase.permission}`, () => {
        mockUserPermissionsService.permissions$.next([testCase.permission]);
        fixture.detectChanges();

        // Should show the section for this permission
        const sectionButton = getNavigationButton(testCase.sectionName);
        expect(sectionButton).toBeTruthy(`${testCase.sectionName} should be visible with ${testCase.permission}`);

        // Should hide all other sections
        testCases.filter(tc => tc.sectionName !== testCase.sectionName).forEach(otherSection => {
          const otherButton = getNavigationButton(otherSection.sectionName);
          expect(otherButton).toBeFalsy(`${otherSection.sectionName} should not be visible`);
        });
      });
    });
  });

  describe('Section Switching', () => {
    it('should update title when switching to Views section', () => {
      component.sectionChangedFn(Section.ADMIN_VIEWS);
      expect(component.title).toBe('Views');
    });

    it('should update title when switching to Users section', () => {
      component.sectionChangedFn(Section.ADMIN_USERS);
      expect(component.title).toBe('Users');
    });

    it('should update title when switching to Application Templates section', () => {
      component.sectionChangedFn(Section.ADMIN_APP_TEMP);
      expect(component.title).toBe('Application Templates');
    });

    it('should update title when switching to Roles section', () => {
      component.sectionChangedFn(Section.ADMIN_ROLE_PERM);
      expect(component.title).toBe('Roles / Permissions');
    });

    it('should update title when switching to Subscriptions section', () => {
      component.sectionChangedFn(Section.ADMIN_SUBS);
      expect(component.title).toBe('Subscriptions');
    });

    it('should navigate with section query param when switching sections', () => {
      component.sectionChangedFn(Section.ADMIN_VIEWS);
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        jasmine.objectContaining({
          queryParams: jasmine.objectContaining({ section: Section.ADMIN_VIEWS }),
        })
      );
    });
  });

  describe('Section Items Configuration', () => {
    it('should have 5 section items', () => {
      expect(component.sectionItems.length).toBe(5);
    });

    it('should map Views section to ViewViews permission', () => {
      const viewsItem = component.sectionItems.find(x => x.section === Section.ADMIN_VIEWS);
      expect(viewsItem).toBeTruthy();
      expect(viewsItem.permission).toBe(SystemPermission.ViewViews);
    });

    it('should map Users section to ViewUsers permission', () => {
      const usersItem = component.sectionItems.find(x => x.section === Section.ADMIN_USERS);
      expect(usersItem).toBeTruthy();
      expect(usersItem.permission).toBe(SystemPermission.ViewUsers);
    });

    it('should map Application Templates section to ViewApplications permission', () => {
      const appTemplatesItem = component.sectionItems.find(x => x.section === Section.ADMIN_APP_TEMP);
      expect(appTemplatesItem).toBeTruthy();
      expect(appTemplatesItem.permission).toBe(SystemPermission.ViewApplications);
    });

    it('should map Roles section to ViewRoles permission', () => {
      const rolesItem = component.sectionItems.find(x => x.section === Section.ADMIN_ROLE_PERM);
      expect(rolesItem).toBeTruthy();
      expect(rolesItem.permission).toBe(SystemPermission.ViewRoles);
    });

    it('should map Subscriptions section to ViewWebhookSubscriptions permission', () => {
      const subsItem = component.sectionItems.find(x => x.section === Section.ADMIN_SUBS);
      expect(subsItem).toBeTruthy();
      expect(subsItem.permission).toBe(SystemPermission.ViewWebhookSubscriptions);
    });
  });

  /**
   * Helper function to get a navigation button by its text content
   */
  function getNavigationButton(buttonText: string): DebugElement | null {
    const buttons = fixture.debugElement.queryAll(By.css('mat-list-item button'));
    return buttons.find(button => {
      const text = button.nativeElement.textContent.trim();
      return text === buttonText;
    }) || null;
  }
});
