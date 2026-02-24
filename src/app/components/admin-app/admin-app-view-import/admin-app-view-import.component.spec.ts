/*
Copyright 2021 Carnegie Mellon University. All Rights Reserved. 
 Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
*/

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminAppViewImportComponent } from './admin-app-view-import.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('AdminAppViewImportComponent', () => {
  let component: AdminAppViewImportComponent;
  let fixture: ComponentFixture<AdminAppViewImportComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AdminAppViewImportComponent],
      imports: [HttpClientTestingModule],
      schemas: [NO_ERRORS_SCHEMA],
    });
    fixture = TestBed.createComponent(AdminAppViewImportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
