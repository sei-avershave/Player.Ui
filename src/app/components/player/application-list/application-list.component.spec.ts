// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ApplicationListComponent } from './application-list.component';
import { ApplicationsService } from '../../../services/applications/applications.service';
import { FocusedAppService } from '../../../services/focused-app/focused-app.service';
import { ComnAuthService, ComnAuthQuery } from '@cmusei/crucible-common';
import { DomSanitizer } from '@angular/platform-browser';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';

describe('ApplicationListComponent', () => {
  let component: ApplicationListComponent;
  let fixture: ComponentFixture<ApplicationListComponent>;
  let mockApplicationsService: jasmine.SpyObj<ApplicationsService>;
  let mockFocusedAppService: Partial<FocusedAppService>;
  let mockAuthService: jasmine.SpyObj<ComnAuthService>;
  let mockAuthQuery: Partial<ComnAuthQuery>;
  let mockSanitizer: jasmine.SpyObj<DomSanitizer>;

  beforeEach(waitForAsync(() => {
    mockApplicationsService = jasmine.createSpyObj('ApplicationsService', [
      'getApplicationsByTeam',
    ]);
    mockApplicationsService.getApplicationsByTeam.and.returnValue(of([]));

    mockFocusedAppService = {
      focusedAppUrl: new BehaviorSubject<string>('about:blank'),
    };

    mockAuthService = jasmine.createSpyObj('ComnAuthService', [
      'logout',
      'isAuthenticated',
    ]);
    mockAuthService.isAuthenticated.and.returnValue(Promise.resolve(true));
    mockAuthQuery = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      userTheme$: of({ id: 'default' } as any),
    };

    mockSanitizer = jasmine.createSpyObj('DomSanitizer', [
      'sanitize',
      'bypassSecurityTrustResourceUrl',
    ]);

    TestBed.configureTestingModule({
      declarations: [ApplicationListComponent],
      providers: [
        { provide: ApplicationsService, useValue: mockApplicationsService },
        { provide: FocusedAppService, useValue: mockFocusedAppService },
        { provide: ComnAuthService, useValue: mockAuthService },
        { provide: ComnAuthQuery, useValue: mockAuthQuery },
        { provide: DomSanitizer, useValue: mockSanitizer },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ApplicationListComponent);
    component = fixture.componentInstance;
    component.viewId = 'test-view-id';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component.teams = [{ id: 'team-1', isPrimary: true } as any];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
