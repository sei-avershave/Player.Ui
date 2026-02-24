// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { AdminViewSearchComponent } from './admin-view-search.component';
import { ViewService, View, ViewStatus } from '../../../generated/player-api';
import { LoggedInUserService } from '../../../services/logged-in-user/logged-in-user.service';
import { DialogService } from '../../../services/dialog/dialog.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MatLegacyDialog as MatDialog } from '@angular/material/legacy-dialog';
import { of } from 'rxjs';
import { AdminViewEditComponent } from './admin-view-edit/admin-view-edit.component';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('AdminViewSearchComponent', () => {
  let component: AdminViewSearchComponent;
  let fixture: ComponentFixture<AdminViewSearchComponent>;
  let mockViewService: jasmine.SpyObj<ViewService>;
  let mockLoggedInUserService: jasmine.SpyObj<LoggedInUserService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockDialog: jasmine.SpyObj<MatDialog>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockActivatedRoute: any;

  const mockViews: View[] = [
    {
      id: 'view-1',
      name: 'Test View 1',
      description: 'Description 1',
      status: ViewStatus.Active,
    } as View,
    {
      id: 'view-2',
      name: 'Test View 2',
      description: 'Description 2',
      status: ViewStatus.Inactive,
    } as View,
  ];

  beforeEach(waitForAsync(() => {
    mockViewService = jasmine.createSpyObj('ViewService', [
      'getViews',
      'getView',
      'createView',
      'updateView',
    ]);
    mockLoggedInUserService = jasmine.createSpyObj('LoggedInUserService', [
      'loggedInUser',
    ]);
    mockDialogService = jasmine.createSpyObj('DialogService', ['confirm']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    mockDialog = jasmine.createSpyObj('MatDialog', ['open']);

    mockActivatedRoute = {
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy('get').and.returnValue(null),
        },
      },
    };

    // Default mock return values
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockViewService.getViews.and.returnValue(of(mockViews) as any);

    TestBed.configureTestingModule({
      declarations: [AdminViewSearchComponent, AdminViewEditComponent],
      imports: [HttpClientTestingModule],
      providers: [
        { provide: ViewService, useValue: mockViewService },
        { provide: LoggedInUserService, useValue: mockLoggedInUserService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: Router, useValue: mockRouter },
        { provide: MatDialog, useValue: mockDialog },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AdminViewSearchComponent);
    component = fixture.componentInstance;

    // Mock the MatSort manually
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component.sort = { sort: jasmine.createSpy('sort') } as any;

    fixture.detectChanges();
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with correct properties', () => {
      expect(component.displayedColumns).toEqual([
        'select',
        'name',
        'description',
        'status',
      ]);
      expect(component.viewActions).toEqual([
        { Value: 'edit', Text: 'Edit View' },
        { Value: 'activate', Text: 'Activate/Deactivate View' },
      ]);
      expect(component.filterString).toBe('');
      expect(component.showEditScreen).toBe(false);
      expect(component.selection).toBeDefined();
    });

    it('should call refreshViews on init', () => {
      spyOn(component, 'refreshViews');
      component.ngOnInit();
      expect(component.refreshViews).toHaveBeenCalled();
    });

    it('should initialize viewDataSource with sort', () => {
      expect(component.viewDataSource).toBeDefined();
      expect(component.viewDataSource.sort).toBe(component.sort);
    });

    it('should check for view ID in route params on init', () => {
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('view-1');
      spyOn(component, 'executeViewAction');

      component.ngOnInit();

      expect(
        mockActivatedRoute.snapshot.queryParamMap.get
      ).toHaveBeenCalledWith('view');
      expect(component.executeViewAction).toHaveBeenCalledWith(
        'edit',
        'view-1'
      );
    });
  });

  describe('refreshViews', () => {
    it('should set isLoading to true when refreshing', () => {
      component.isLoading = false;
      component.refreshViews();
      expect(component.isLoading).toBe(true);
    });

    it('should call getViews from ViewService', (done) => {
      component.refreshViews();

      setTimeout(() => {
        expect(mockViewService.getViews).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should update viewDataSource with views', (done) => {
      component.refreshViews();

      setTimeout(() => {
        expect(component.viewDataSource.data).toEqual(mockViews);
        done();
      }, 0);
    });

    it('should set isLoading to false after load', (done) => {
      component.refreshViews();

      setTimeout(() => {
        expect(component.isLoading).toBe(false);
        done();
      }, 0);
    });

    it('should set showEditScreen to false', () => {
      component.showEditScreen = true;
      component.refreshViews();
      expect(component.showEditScreen).toBe(false);
    });
  });

  describe('addNewView', () => {
    it('should create a new view with default values', () => {
      const newView: View = {
        id: 'new-view-id',
        name: 'New View',
        description: 'Add description',
        status: ViewStatus.Active,
      } as View;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.createView.and.returnValue(of(newView) as any);
      spyOn(component, 'refreshViews');
      spyOn(component, 'executeViewAction');

      component.addNewView();

      expect(mockViewService.createView).toHaveBeenCalledWith(
        jasmine.objectContaining({
          name: 'New View',
          description: 'Add description',
          status: ViewStatus.Active,
        })
      );
    });

    it('should refresh views after creation', (done) => {
      const newView: View = {
        id: 'new-view-id',
        name: 'New View',
        description: 'Add description',
        status: ViewStatus.Active,
      } as View;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.createView.and.returnValue(of(newView) as any);
      spyOn(component, 'refreshViews');

      component.addNewView();

      setTimeout(() => {
        expect(component.refreshViews).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should execute edit action for new view', (done) => {
      const newView: View = {
        id: 'new-view-id',
        name: 'New View',
        description: 'Add description',
        status: ViewStatus.Active,
      } as View;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.createView.and.returnValue(of(newView) as any);
      spyOn(component, 'executeViewAction');

      component.addNewView();

      setTimeout(() => {
        expect(component.executeViewAction).toHaveBeenCalledWith(
          'edit',
          'new-view-id'
        );
        done();
      }, 0);
    });
  });

  describe('executeViewAction - edit', () => {
    it('should get view from service when editing', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(mockViews[0]) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component.adminViewEditComponent = {
        resetStepper: jasmine.createSpy('resetStepper'),
        updateView: jasmine.createSpy('updateView'),
        updateApplicationTemplates: jasmine.createSpy(
          'updateApplicationTemplates'
        ),
        setView: jasmine.createSpy('setView'),
        updateViewTeams: jasmine.createSpy('updateViewTeams'),
      } as any;

      component.executeViewAction('edit', 'view-1');

      expect(mockViewService.getView).toHaveBeenCalledWith('view-1');
    });

    it('should reset stepper when editing', (done) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(mockViews[0]) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component.adminViewEditComponent = {
        resetStepper: jasmine.createSpy('resetStepper'),
        updateView: jasmine.createSpy('updateView'),
        updateApplicationTemplates: jasmine.createSpy(
          'updateApplicationTemplates'
        ),
        setView: jasmine.createSpy('setView'),
        updateViewTeams: jasmine.createSpy('updateViewTeams'),
      } as any;

      component.executeViewAction('edit', 'view-1');

      setTimeout(() => {
        expect(
          component.adminViewEditComponent.resetStepper
        ).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should update view and application templates', (done) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(mockViews[0]) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component.adminViewEditComponent = {
        resetStepper: jasmine.createSpy('resetStepper'),
        updateView: jasmine.createSpy('updateView'),
        updateApplicationTemplates: jasmine.createSpy(
          'updateApplicationTemplates'
        ),
        setView: jasmine.createSpy('setView'),
        updateViewTeams: jasmine.createSpy('updateViewTeams'),
      } as any;

      component.executeViewAction('edit', 'view-1');

      setTimeout(() => {
        expect(component.adminViewEditComponent.updateView).toHaveBeenCalled();
        expect(
          component.adminViewEditComponent.updateApplicationTemplates
        ).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should set view and update view teams', (done) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(mockViews[0]) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component.adminViewEditComponent = {
        resetStepper: jasmine.createSpy('resetStepper'),
        updateView: jasmine.createSpy('updateView'),
        updateApplicationTemplates: jasmine.createSpy(
          'updateApplicationTemplates'
        ),
        setView: jasmine.createSpy('setView'),
        updateViewTeams: jasmine.createSpy('updateViewTeams'),
      } as any;

      component.executeViewAction('edit', 'view-1');

      setTimeout(() => {
        expect(component.adminViewEditComponent.setView).toHaveBeenCalledWith(
          mockViews[0]
        );
        expect(
          component.adminViewEditComponent.updateViewTeams
        ).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should show edit screen when editing', (done) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(mockViews[0]) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component.adminViewEditComponent = {
        resetStepper: jasmine.createSpy('resetStepper'),
        updateView: jasmine.createSpy('updateView'),
        updateApplicationTemplates: jasmine.createSpy(
          'updateApplicationTemplates'
        ),
        setView: jasmine.createSpy('setView'),
        updateViewTeams: jasmine.createSpy('updateViewTeams'),
      } as any;

      component.showEditScreen = false;
      component.executeViewAction('edit', 'view-1');

      setTimeout(() => {
        expect(component.showEditScreen).toBe(true);
        done();
      }, 0);
    });
  });

  describe('executeViewAction - activate', () => {
    it('should show activate dialog for inactive view', (done) => {
      const inactiveView = { ...mockViews[1], status: ViewStatus.Inactive };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(inactiveView) as any);
      mockDialogService.confirm.and.returnValue(of({ confirm: false }));

      component.executeViewAction('activate', 'view-2');

      setTimeout(() => {
        expect(mockDialogService.confirm).toHaveBeenCalledWith(
          'Activate View?',
          'Do you wish to Activate view Test View 2?'
        );
        done();
      }, 0);
    });

    it('should show deactivate dialog for active view', (done) => {
      const activeView = { ...mockViews[0], status: ViewStatus.Active };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(activeView) as any);
      mockDialogService.confirm.and.returnValue(of({ confirm: false }));

      component.executeViewAction('activate', 'view-1');

      setTimeout(() => {
        expect(mockDialogService.confirm).toHaveBeenCalledWith(
          'Deactivate View?',
          'Do you wish to deactivate view Test View 1?'
        );
        done();
      }, 0);
    });

    it('should update view status to active when confirmed', (done) => {
      const inactiveView = { ...mockViews[1], status: ViewStatus.Inactive };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(inactiveView) as any);
      mockDialogService.confirm.and.returnValue(of({ confirm: true }));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.updateView.and.returnValue(
        of({ ...inactiveView, status: ViewStatus.Active }) as any
      );
      spyOn(component, 'refreshViews');

      component.executeViewAction('activate', 'view-2');

      setTimeout(() => {
        expect(mockViewService.updateView).toHaveBeenCalledWith(
          'view-2',
          jasmine.objectContaining({ status: ViewStatus.Active })
        );
        done();
      }, 0);
    });

    it('should update view status to inactive when confirmed', (done) => {
      const activeView = { ...mockViews[0], status: ViewStatus.Active };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(activeView) as any);
      mockDialogService.confirm.and.returnValue(of({ confirm: true }));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.updateView.and.returnValue(
        of({ ...activeView, status: ViewStatus.Inactive }) as any
      );
      spyOn(component, 'refreshViews');

      component.executeViewAction('activate', 'view-1');

      setTimeout(() => {
        expect(mockViewService.updateView).toHaveBeenCalledWith(
          'view-1',
          jasmine.objectContaining({ status: ViewStatus.Inactive })
        );
        done();
      }, 0);
    });

    it('should refresh views after activation update', (done) => {
      const inactiveView = { ...mockViews[1], status: ViewStatus.Inactive };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(inactiveView) as any);
      mockDialogService.confirm.and.returnValue(of({ confirm: true }));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.updateView.and.returnValue(
        of({ ...inactiveView, status: ViewStatus.Active }) as any
      );
      spyOn(component, 'refreshViews');

      component.executeViewAction('activate', 'view-2');

      setTimeout(() => {
        expect(component.refreshViews).toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should not update view when activation is cancelled', (done) => {
      const inactiveView = { ...mockViews[1], status: ViewStatus.Inactive };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockViewService.getView.and.returnValue(of(inactiveView) as any);
      mockDialogService.confirm.and.returnValue(of({ confirm: false }));

      component.executeViewAction('activate', 'view-2');

      setTimeout(() => {
        expect(mockViewService.updateView).not.toHaveBeenCalled();
        done();
      }, 0);
    });
  });

  describe('executeViewAction - default', () => {
    it('should alert for unknown action', () => {
      spyOn(window, 'alert');
      component.executeViewAction('unknown', 'view-1');
      expect(window.alert).toHaveBeenCalledWith('Unknown Action');
    });
  });

  describe('applyFilter', () => {
    beforeEach(() => {
      component.viewDataSource.data = mockViews;
    });

    it('should set filterString', () => {
      component.applyFilter('test');
      expect(component.filterString).toBe('test');
    });

    it('should apply lowercase filter to data source', () => {
      component.applyFilter('TEST VIEW');
      expect(component.viewDataSource.filter).toBe('test view');
    });

    it('should trim whitespace from filter', () => {
      component.applyFilter('  test  ');
      expect(component.viewDataSource.filter).toBe('test');
    });
  });

  describe('clearFilter', () => {
    it('should call applyFilter with empty string', () => {
      spyOn(component, 'applyFilter');
      component.clearFilter();
      expect(component.applyFilter).toHaveBeenCalledWith('');
    });
  });

  describe('Selection Management', () => {
    beforeEach(() => {
      component.viewDataSource.data = mockViews;
      component.viewDataSource.filteredData = mockViews;
      component.selection.clear();
    });

    it('should detect when all rows are selected', () => {
      component.selection.select('view-1');
      component.selection.select('view-2');
      expect(component.isAllSelected()).toBe(true);
    });

    it('should detect when not all rows are selected', () => {
      component.selection.select('view-1');
      expect(component.isAllSelected()).toBe(false);
    });

    it('should select all rows when none selected', () => {
      component.toggleAllRows();
      expect(component.selection.selected.length).toBe(2);
      expect(component.selection.isSelected('view-1')).toBe(true);
      expect(component.selection.isSelected('view-2')).toBe(true);
    });

    it('should clear selection when all rows selected', () => {
      component.selection.select('view-1');
      component.selection.select('view-2');
      component.toggleAllRows();
      expect(component.selection.selected.length).toBe(0);
    });
  });

  describe('Dialog Management', () => {
    it('should open dialog with template', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockDialogRef = { close: jasmine.createSpy('close') } as any;
      mockDialog.open.and.returnValue(mockDialogRef);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const templateRef = {} as any;
      component.openDialog(templateRef);

      expect(mockDialog.open).toHaveBeenCalledWith(templateRef, {
        disableClose: true,
        autoFocus: true,
      });
    });

    it('should store dialog reference', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockDialogRef = { close: jasmine.createSpy('close') } as any;
      mockDialog.open.and.returnValue(mockDialogRef);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const templateRef = {} as any;
      component.openDialog(templateRef);

      expect(component['dialogRef']).toBe(mockDialogRef);
    });

    it('should close dialog', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockDialogRef = { close: jasmine.createSpy('close') } as any;
      component['dialogRef'] = mockDialogRef;

      component.closeDialog();

      expect(mockDialogRef.close).toHaveBeenCalled();
    });
  });

  describe('Import/Export', () => {
    it('should close dialog and refresh on import complete', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockDialogRef = { close: jasmine.createSpy('close') } as any;
      component['dialogRef'] = mockDialogRef;
      spyOn(component, 'refreshViews');

      component.importComplete();

      expect(mockDialogRef.close).toHaveBeenCalled();
      expect(component.refreshViews).toHaveBeenCalled();
    });
  });

  describe('onEditComplete', () => {
    it('should refresh views', () => {
      spyOn(component, 'refreshViews');
      component.onEditComplete('view-1');
      expect(component.refreshViews).toHaveBeenCalled();
    });
  });
});
