// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { TopbarComponent } from './topbar.component';
import { UserPermissionsService } from '../../../services/permissions/user-permissions.service';
import { LoggedInUserService } from '../../../services/logged-in-user/logged-in-user.service';
import { ComnAuthService, ComnAuthQuery, Theme } from '@cmusei/crucible-common';
import { MatLegacyDialog as MatDialog } from '@angular/material/legacy-dialog';
import { DialogService } from '../../../services/dialog/dialog.service';
import { MatLegacySnackBar } from '@angular/material/legacy-snack-bar';
import { of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TopbarView } from './topbar.models';
import { MatLegacyMenuModule } from '@angular/material/legacy-menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MatLegacySlideToggleModule } from '@angular/material/legacy-slide-toggle';
import { RouterTestingModule } from '@angular/router/testing';
import { ClipboardModule } from 'ngx-clipboard';
import { DomSanitizer } from '@angular/platform-browser';

describe('TopbarComponent', () => {
  let component: TopbarComponent;
  let fixture: ComponentFixture<TopbarComponent>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockLoggedInUserService: jasmine.SpyObj<LoggedInUserService>;
  let mockAuthService: jasmine.SpyObj<ComnAuthService>;
  let mockAuthQuery: jasmine.SpyObj<ComnAuthQuery>;
  let mockDialog: jasmine.SpyObj<MatDialog>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockSnackbar: jasmine.SpyObj<MatLegacySnackBar>;
  let mockIconRegistry: jasmine.SpyObj<MatIconRegistry>;
  let mockSanitizer: jasmine.SpyObj<DomSanitizer>;

  const mockUser = {
    profile: {
      name: 'Test User',
      sub: '123',
    },
  } as any;

  const mockTeam = {
    id: 'team-1',
    name: 'Test Team',
  };

  beforeEach(waitForAsync(() => {
    // Create mock services
    mockUserPermissionsService = jasmine.createSpyObj('UserPermissionsService', [
      'canViewAdminstration',
      'can',
      'hasPermission',
      'load',
    ]);

    mockLoggedInUserService = jasmine.createSpyObj('LoggedInUserService', [], {
      loggedInUser$: of(mockUser),
    });

    mockAuthService = jasmine.createSpyObj('ComnAuthService', [
      'logout',
      'setUserTheme',
    ]);

    mockAuthQuery = jasmine.createSpyObj('ComnAuthQuery', [], {
      userTheme$: of('light-theme'),
    });

    mockDialog = jasmine.createSpyObj('MatDialog', ['open', 'closeAll']);

    mockDialogService = jasmine.createSpyObj('DialogService', ['confirm']);

    mockSnackbar = jasmine.createSpyObj('MatLegacySnackBar', ['open']);

    mockIconRegistry = jasmine.createSpyObj('MatIconRegistry', [
      'addSvgIcon',
      'getNamedSvgIcon',
    ]);
    mockIconRegistry.getNamedSvgIcon.and.returnValue(of(document.createElementNS('http://www.w3.org/2000/svg', 'svg')));

    mockSanitizer = jasmine.createSpyObj('DomSanitizer', ['bypassSecurityTrustResourceUrl']);

    TestBed.configureTestingModule({
      declarations: [TopbarComponent],
      imports: [
        MatLegacyMenuModule,
        MatToolbarModule,
        MatIconModule,
        MatLegacySlideToggleModule,
        RouterTestingModule,
        ClipboardModule,
      ],
      providers: [
        { provide: UserPermissionsService, useValue: mockUserPermissionsService },
        { provide: LoggedInUserService, useValue: mockLoggedInUserService },
        { provide: ComnAuthService, useValue: mockAuthService },
        { provide: ComnAuthQuery, useValue: mockAuthQuery },
        { provide: MatDialog, useValue: mockDialog },
        { provide: DialogService, useValue: mockDialogService },
        { provide: MatLegacySnackBar, useValue: mockSnackbar },
        { provide: MatIconRegistry, useValue: mockIconRegistry },
        { provide: DomSanitizer, useValue: mockSanitizer },
      ],
      schemas: [NO_ERRORS_SCHEMA], // Ignore child components
    }).compileComponents();
  }));

  beforeEach(() => {
    // Set default mock returns
    mockUserPermissionsService.canViewAdminstration.and.returnValue(of(false));
    mockUserPermissionsService.can.and.returnValue(of(false));
  });

  function createComponent() {
    fixture = TestBed.createComponent(TopbarComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Permission-based UI visibility', () => {
    it('should show administration link when user has View permissions', (done) => {
      // Arrange
      mockUserPermissionsService.canViewAdminstration.and.returnValue(of(true));
      createComponent();
      component.topbarView = TopbarView.PLAYER_HOME;

      // Act
      fixture.detectChanges();

      // Assert
      expect(component.showAdministration$).toBeDefined();
      component.showAdministration$.subscribe((canView) => {
        expect(canView).toBe(true);
        done();
      });
    });

    it('should hide administration link when user does not have View permissions', (done) => {
      // Arrange
      mockUserPermissionsService.canViewAdminstration.and.returnValue(of(false));
      createComponent();
      component.topbarView = TopbarView.PLAYER_HOME;

      // Act
      fixture.detectChanges();

      // Assert
      component.showAdministration$.subscribe((canView) => {
        expect(canView).toBe(false);
        done();
      });
    });

    it('should show Edit View link when user has ManageViews permission', (done) => {
      // Arrange
      mockUserPermissionsService.can.and.returnValue(of(true));
      createComponent();
      component.team = mockTeam;
      component.viewId = 'view-1';

      // Act
      fixture.detectChanges();

      // Assert
      expect(component.showEditView$).toBeDefined();
      component.showEditView$.subscribe((canEdit) => {
        expect(canEdit).toBe(true);
        done();
      });
    });

    it('should hide Edit View link when user does not have ManageViews permission', (done) => {
      // Arrange
      mockUserPermissionsService.can.and.returnValue(of(false));
      createComponent();
      component.team = mockTeam;
      component.viewId = 'view-1';

      // Act
      fixture.detectChanges();

      // Assert
      component.showEditView$.subscribe((canEdit) => {
        expect(canEdit).toBe(false);
        done();
      });
    });
  });

  describe('User interactions', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should emit setTeam event when setTeamFn is called', () => {
      // Arrange
      spyOn(component.setTeam, 'emit');
      const teamId = 'new-team-id';

      // Act
      component.setTeamFn(teamId);

      // Assert
      expect(component.setTeam.emit).toHaveBeenCalledWith(teamId);
    });

    it('should emit editView event when editFn is called', () => {
      // Arrange
      spyOn(component.editView, 'emit');
      const mockEvent = { preventDefault: jasmine.createSpy('preventDefault') };

      // Act
      component.editFn(mockEvent);

      // Assert
      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(component.editView.emit).toHaveBeenCalledWith(mockEvent);
    });

    it('should emit editView event with isNewBrowserTab flag when editFnNewTab is called', () => {
      // Arrange
      spyOn(component.editView, 'emit');
      const mockEvent = { someProperty: 'value' };

      // Act
      component.editFnNewTab(mockEvent);

      // Assert
      expect(component.editView.emit).toHaveBeenCalledWith({
        ...mockEvent,
        isNewBrowserTab: true,
      });
    });

    it('should emit sidenavToggle event when sidenavToggleFn is called', () => {
      // Arrange
      spyOn(component.sidenavToggle, 'emit');
      component.sidenav = { opened: true };

      // Act
      component.sidenavToggleFn();

      // Assert
      expect(component.sidenavToggle.emit).toHaveBeenCalledWith(false);
    });

    it('should call authService.logout when logout is called', () => {
      // Act
      component.logout();

      // Assert
      expect(mockAuthService.logout).toHaveBeenCalled();
    });

    it('should open user presence dialog when openUserPresence is called', () => {
      // Act
      component.openUserPresence();

      // Assert
      expect(mockDialog.open).toHaveBeenCalledWith(
        component.userPresenceDialog,
        {
          height: '75%',
          width: '75%',
        }
      );
    });

    it('should close all dialogs when closeUserPresence is called', () => {
      // Act
      component.closeUserPresence();

      // Assert
      expect(mockDialog.closeAll).toHaveBeenCalled();
    });

    it('should set user theme when themeFn is called', () => {
      // Arrange
      const mockEvent = { checked: true };

      // Act
      component.themeFn(mockEvent);

      // Assert
      expect(mockAuthService.setUserTheme).toHaveBeenCalledWith(Theme.DARK);
    });

    it('should return correct edit view URL', () => {
      // Arrange
      component.viewId = 'test-view-id';
      const baseURI = document.baseURI;

      // Act
      const url = component.getEditViewUrl();

      // Assert
      expect(url).toBe(`${baseURI}/admin?section=views&view=test-view-id`);
    });

    it('should show confirmation dialog when resetUI is called', () => {
      // Arrange
      component.team = mockTeam;
      mockDialogService.confirm.and.returnValue(of({ confirm: false })); // Return false to prevent reload

      // Act
      component.resetUI();

      // Assert
      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Reset UI?',
        `Are you sure that you want to reset your UI preferences for the ${mockTeam.name} Team?`
      );
    });

    it('should open snackbar with message when openSnackBar is called', () => {
      // Arrange
      const message = 'Test message';

      // Act
      component.openSnackBar(message);

      // Assert
      expect(mockSnackbar.open).toHaveBeenCalledWith(message, '', {
        verticalPosition: 'top',
        duration: 2000,
      });
    });
  });

  describe('Lifecycle hooks', () => {
    it('should initialize currentUser$ and theme$ on ngOnInit', (done) => {
      // Arrange
      createComponent();

      // Act
      component.ngOnInit();

      // Assert
      expect(component.currentUser$).toBeDefined();
      expect(component.theme$).toBeDefined();

      component.currentUser$.subscribe((user) => {
        expect(user).toEqual(mockUser);
      });

      component.theme$.subscribe((theme) => {
        expect(theme).toBe('light-theme');
        done();
      });
    });

    it('should complete unsubscribe$ subject on ngOnDestroy', () => {
      // Arrange
      createComponent();
      spyOn(component.unsubscribe$, 'next');
      spyOn(component.unsubscribe$, 'complete');

      // Act
      component.ngOnDestroy();

      // Assert
      expect(component.unsubscribe$.next).toHaveBeenCalledWith(null);
      expect(component.unsubscribe$.complete).toHaveBeenCalled();
    });
  });
});
