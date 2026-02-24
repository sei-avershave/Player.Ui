/*
Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
*/

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { AppAdminSubscriptionSearchComponent } from './app-admin-subscription-search.component';
import {
  WebhookService,
  WebhookSubscription,
  EventType,
} from '../../../generated/player-api';
import { DialogService } from '../../../services/dialog/dialog.service';
import { of, throwError } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('AppAdminSubscriptionSearchComponent', () => {
  let component: AppAdminSubscriptionSearchComponent;
  let fixture: ComponentFixture<AppAdminSubscriptionSearchComponent>;
  let mockWebhookService: jasmine.SpyObj<WebhookService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;

  const mockSubscriptions: WebhookSubscription[] = [
    {
      id: 'sub-1',
      name: 'Test Subscription 1',
      lastError: '',
      eventTypes: [EventType.ViewCreated, EventType.ViewDeleted],
    } as WebhookSubscription,
    {
      id: 'sub-2',
      name: 'Test Subscription 2',
      lastError: 'Connection timeout',
      eventTypes: [EventType.ViewCreated],
    } as WebhookSubscription,
  ];

  beforeEach(waitForAsync(() => {
    mockWebhookService = jasmine.createSpyObj('WebhookService', [
      'getAllWebhooks',
    ]);
    mockDialogService = jasmine.createSpyObj('DialogService', [
      'editSubscription',
    ]);

    // Default mock return values
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockWebhookService.getAllWebhooks.and.returnValue(
      of(mockSubscriptions) as any
    );

    TestBed.configureTestingModule({
      declarations: [AppAdminSubscriptionSearchComponent],
      providers: [
        { provide: WebhookService, useValue: mockWebhookService },
        { provide: DialogService, useValue: mockDialogService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AppAdminSubscriptionSearchComponent);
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
        'name',
        'lastError',
        'eventTypes',
      ]);
      expect(component.editing).toBe(false);
      expect(component.filterStr).toBe('');
      expect(component.unsubscribe$).toBeDefined();
    });

    it('should initialize dataSource on ngOnInit', () => {
      expect(component.dataSource).toBeDefined();
      expect(component.dataSource.sort).toBe(component.sort);
    });

    it('should call refreshSubs on init', () => {
      spyOn(component, 'refreshSubs');
      component.ngOnInit();
      expect(component.refreshSubs).toHaveBeenCalled();
    });

    it('should sort dataSource by name ascending', () => {
      expect(component.sort.sort).toHaveBeenCalledWith(
        jasmine.objectContaining({ id: 'name', start: 'asc' })
      );
    });
  });

  describe('ngOnDestroy', () => {
    it('should emit null on unsubscribe$ subject', () => {
      spyOn(component.unsubscribe$, 'next');
      component.ngOnDestroy();
      expect(component.unsubscribe$.next).toHaveBeenCalledWith(null);
    });

    it('should complete unsubscribe$ subject', () => {
      spyOn(component.unsubscribe$, 'complete');
      component.ngOnDestroy();
      expect(component.unsubscribe$.complete).toHaveBeenCalled();
    });
  });

  describe('refreshSubs', () => {
    it('should call getAllWebhooks from WebhookService', (done) => {
      component.refreshSubs();

      setTimeout(() => {
        expect(mockWebhookService.getAllWebhooks).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should update dataSource with subscriptions', (done) => {
      component.refreshSubs();

      setTimeout(() => {
        expect(component.dataSource.data).toEqual(mockSubscriptions);
        done();
      }, 0);
    });

    it('should handle empty subscriptions array', (done) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockWebhookService.getAllWebhooks.and.returnValue(of([]) as any);

      component.refreshSubs();

      setTimeout(() => {
        expect(component.dataSource.data).toEqual([]);
        done();
      }, 0);
    });

    it('should unsubscribe when unsubscribe$ emits', (done) => {
      const subscriptionSpy = jasmine.createSpy('subscription');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mockWebhookService.getAllWebhooks.and.returnValue(of(mockSubscriptions) as any);

      component.refreshSubs();
      component.unsubscribe$.next(null);

      setTimeout(() => {
        // If properly unsubscribed, no further emissions should occur
        expect(component.dataSource.data).toEqual(mockSubscriptions);
        done();
      }, 0);
    });
  });

  describe('addNewSubscription', () => {
    it('should call dialogService.editSubscription', () => {
      mockDialogService.editSubscription.and.returnValue(of(true));

      component.addNewSubscription();

      expect(mockDialogService.editSubscription).toHaveBeenCalledWith();
    });

    it('should call refreshSubs after dialog closes', (done) => {
      mockDialogService.editSubscription.and.returnValue(of(true));
      spyOn(component, 'refreshSubs');

      component.addNewSubscription();

      setTimeout(() => {
        expect(component.refreshSubs).toHaveBeenCalled();
        done();
      }, 0);
    });
  });

  describe('editSubscription', () => {
    it('should call dialogService.editSubscription with subscription', () => {
      mockDialogService.editSubscription.and.returnValue(of(false));

      component.editSubscription(mockSubscriptions[0]);

      expect(mockDialogService.editSubscription).toHaveBeenCalledWith(
        mockSubscriptions[0]
      );
    });

    it('should call refreshSubs when dialog returns false (success)', (done) => {
      mockDialogService.editSubscription.and.returnValue(of(false));
      spyOn(component, 'refreshSubs');

      component.editSubscription(mockSubscriptions[0]);

      setTimeout(() => {
        expect(component.refreshSubs).toHaveBeenCalled();
        done();
      }, 0);
    });

    it('should log error when dialog returns true (error)', (done) => {
      mockDialogService.editSubscription.and.returnValue(of(true));
      spyOn(console, 'log');

      component.editSubscription(mockSubscriptions[0]);

      setTimeout(() => {
        expect(console.log).toHaveBeenCalledWith(
          'Error editing/creating subscription'
        );
        done();
      }, 0);
    });

    it('should not refresh when error occurs', (done) => {
      mockDialogService.editSubscription.and.returnValue(of(true));
      spyOn(component, 'refreshSubs');

      component.editSubscription(mockSubscriptions[0]);

      setTimeout(() => {
        expect(component.refreshSubs).not.toHaveBeenCalled();
        done();
      }, 0);
    });
  });

  describe('applyFilter', () => {
    beforeEach(() => {
      component.dataSource.data = mockSubscriptions;
    });

    it('should set filterStr', () => {
      component.applyFilter('test');
      expect(component.filterStr).toBe('test');
    });

    it('should apply lowercase filter to data source', () => {
      component.applyFilter('TEST SUBSCRIPTION');
      expect(component.dataSource.filter).toBe('test subscription');
    });

    it('should trim whitespace from filter', () => {
      component.applyFilter('  test  ');
      expect(component.dataSource.filter).toBe('test');
    });

    it('should handle empty filter string', () => {
      component.applyFilter('');
      expect(component.filterStr).toBe('');
      expect(component.dataSource.filter).toBe('');
    });
  });

  describe('clearFilter', () => {
    it('should call applyFilter with empty string', () => {
      spyOn(component, 'applyFilter');
      component.clearFilter();
      expect(component.applyFilter).toHaveBeenCalledWith('');
    });

    it('should clear filterStr', () => {
      component.filterStr = 'test';
      component.clearFilter();
      expect(component.filterStr).toBe('');
    });
  });
});
