// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { TestBed, waitForAsync } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import {
  ComnAuthQuery,
  ComnSettingsService,
  Theme,
} from '@cmusei/crucible-common';
import { of } from 'rxjs';

describe('AppComponent', () => {
  let mockAuthQuery: Partial<ComnAuthQuery>;
  let mockSettingsService: Partial<ComnSettingsService>;

  beforeEach(waitForAsync(() => {
    mockAuthQuery = {
      userTheme$: of(Theme.LIGHT),
    };

    mockSettingsService = {
      settings: {
        AppTitle: 'Player',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any,
    };

    TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [HttpClientTestingModule],
      providers: [
        { provide: ComnAuthQuery, useValue: mockAuthQuery },
        { provide: ComnSettingsService, useValue: mockSettingsService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  it('should create the app', waitForAsync(() => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app).toBeTruthy();
  }));

  it('should have theme$ observable', waitForAsync(() => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app.theme$).toBeDefined();
  }));

  it('should initialize with theme', waitForAsync(() => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const app = fixture.debugElement.componentInstance;
    expect(app.componentCssClass).toBeDefined();
  }));
});
