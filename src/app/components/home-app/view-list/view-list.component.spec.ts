// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ViewListComponent } from './view-list.component';
import { ViewsService } from '../../../services/views/views.service';
import { DialogService } from '../../../services/dialog/dialog.service';
import { UserPermissionsService } from '../../../services/permissions/user-permissions.service';
import { BehaviorSubject, of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { View } from '../../../generated/player-api';
import { MatLegacyTableModule as MatTableModule } from '@angular/material/legacy-table';
import { MatSortModule } from '@angular/material/sort';
import { FormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

describe('ViewListComponent', () => {
  let component: ViewListComponent;
  let fixture: ComponentFixture<ViewListComponent>;
  let mockViewsService: jasmine.SpyObj<ViewsService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let viewsSubject: BehaviorSubject<View[]>;

  const mockViews: View[] = [
    {
      id: '1',
      name: 'Test View 1',
      description: 'Description 1',
      status: 'Active',
    } as View,
    {
      id: '2',
      name: 'Test View 2',
      description: 'Description 2',
      status: 'Active',
    } as View,
    {
      id: '3',
      name: 'Inactive View',
      description: 'Should not appear',
      status: 'Inactive',
    } as View,
  ];

  beforeEach(waitForAsync(() => {
    // Create mock services
    viewsSubject = new BehaviorSubject<View[]>([]);

    mockViewsService = jasmine.createSpyObj('ViewsService', [
      'loadMyViews',
      'createView',
    ]);
    mockViewsService.loadMyViews.and.returnValue(of(mockViews));
    mockViewsService.createView.and.returnValue(of({} as View));
    Object.defineProperty(mockViewsService, 'views$', {
      get: () => viewsSubject.asObservable(),
    });

    mockDialogService = jasmine.createSpyObj('DialogService', ['name']);

    mockUserPermissionsService = jasmine.createSpyObj('UserPermissionsService', [
      'hasPermission',
      'load',
    ]);
    mockUserPermissionsService.hasPermission.and.returnValue(of(false));
    mockUserPermissionsService.load.and.returnValue(of([]));

    TestBed.configureTestingModule({
      declarations: [ViewListComponent],
      imports: [
        MatTableModule,
        MatSortModule,
        FormsModule,
        NoopAnimationsModule,
      ],
      providers: [
        { provide: ViewsService, useValue: mockViewsService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: UserPermissionsService, useValue: mockUserPermissionsService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(ViewListComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Permission-based UI visibility', () => {
    it('should show Add New View button when user has CreateViews permission', (done) => {
      mockUserPermissionsService.hasPermission.and.returnValue(of(true));
      createComponent();
      fixture.detectChanges();

      component.canCreate$.subscribe((canCreate) => {
        expect(canCreate).toBe(true);
        done();
      });
    });

    it('should hide Add New View button when user lacks CreateViews permission', (done) => {
      mockUserPermissionsService.hasPermission.and.returnValue(of(false));
      createComponent();
      fixture.detectChanges();

      component.canCreate$.subscribe((canCreate) => {
        expect(canCreate).toBe(false);
        done();
      });
    });
  });

  describe('View data loading', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should load views on initialization', () => {
      fixture.detectChanges();
      expect(mockViewsService.loadMyViews).toHaveBeenCalled();
    });

    it('should load user permissions on initialization', () => {
      fixture.detectChanges();
      expect(mockUserPermissionsService.load).toHaveBeenCalled();
    });

    it('should filter out non-active views from display', () => {
      viewsSubject.next(mockViews);
      fixture.detectChanges();

      const activeViews = component.dataSource.data;
      expect(activeViews.length).toBe(2);
      expect(activeViews.every((v) => v.status === 'Active')).toBe(true);
      expect(activeViews.find((v) => v.id === '3')).toBeUndefined();
    });

    it('should populate dataSource with active views', () => {
      const activeViews = mockViews.filter((v) => v.status === 'Active');
      viewsSubject.next(mockViews);
      fixture.detectChanges();

      expect(component.dataSource.data).toEqual(activeViews);
    });

    it('should initialize with empty filter string', () => {
      fixture.detectChanges();
      expect(component.filterString).toBe('');
    });
  });

  describe('Filter functionality', () => {
    beforeEach(() => {
      createComponent();
      viewsSubject.next(mockViews);
      fixture.detectChanges();
    });

    it('should apply filter to dataSource', () => {
      const filterValue = 'Test View 1';
      component.applyFilter(filterValue);

      expect(component.dataSource.filter).toBe(filterValue.toLowerCase());
      expect(component.filterString).toBe(filterValue);
    });

    it('should trim whitespace from filter value', () => {
      const filterValue = '  Test View 1  ';
      component.applyFilter(filterValue);

      expect(component.dataSource.filter).toBe(filterValue.trim().toLowerCase());
    });

    it('should convert filter to lowercase', () => {
      const filterValue = 'TEST VIEW 1';
      component.applyFilter(filterValue);

      expect(component.dataSource.filter).toBe(filterValue.toLowerCase());
    });

    it('should clear filter when clearFilter is called', () => {
      component.applyFilter('Test View 1');
      expect(component.filterString).toBe('Test View 1');

      component.clearFilter();

      expect(component.filterString).toBe('');
      expect(component.dataSource.filter).toBe('');
    });

    it('should filter dataSource based on view name', () => {
      component.applyFilter('Test View 1');
      fixture.detectChanges();

      const filteredData = component.dataSource.filteredData;
      expect(filteredData.length).toBe(1);
      expect(filteredData[0].name).toBe('Test View 1');
    });
  });

  describe('Create view functionality', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should open dialog when create is called', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.create();

      expect(mockDialogService.name).toHaveBeenCalledWith(
        'Create New View?',
        '',
        { nameValue: '' }
      );
    });

    it('should create view when dialog is confirmed', () => {
      const newViewName = 'New Test View';
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: false, nameValue: newViewName })
      );

      component.create();

      expect(mockViewsService.createView).toHaveBeenCalledWith({
        name: newViewName,
        description: 'Add description',
      });
    });

    it('should not create view when dialog is cancelled', () => {
      mockDialogService.name.and.returnValue(
        of({ wasCancelled: true, nameValue: '' })
      );

      component.create();

      expect(mockViewsService.createView).not.toHaveBeenCalled();
    });
  });

  describe('Data table configuration', () => {
    beforeEach(() => {
      createComponent();
      fixture.detectChanges();
    });

    it('should have correct displayed columns', () => {
      expect(component.displayedColumns).toEqual(['name', 'description']);
    });

    it('should set sort on dataSource after view init', () => {
      component.ngAfterViewInit();
      expect(component.dataSource.sort).toBe(component.sort);
    });
  });

  describe('Lifecycle hooks', () => {
    it('should initialize filterString to empty string on ngOnInit', () => {
      createComponent();
      component.ngOnInit();
      expect(component.filterString).toBe('');
    });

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
