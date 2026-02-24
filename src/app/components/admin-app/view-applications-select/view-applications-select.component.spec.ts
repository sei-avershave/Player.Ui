// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ViewApplicationsSelectComponent } from './view-applications-select.component';
import { ApplicationService } from '../../../generated/player-api/api/application.service';
import { DialogService } from '../../../services/dialog/dialog.service';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import {
  View,
  Application,
  ApplicationTemplate,
} from '../../../generated/player-api';

describe('ViewApplicationsSelectComponent', () => {
  let component: ViewApplicationsSelectComponent;
  let fixture: ComponentFixture<ViewApplicationsSelectComponent>;
  let mockApplicationService: jasmine.SpyObj<ApplicationService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;

  const mockView: View = {
    id: 'view-1',
    name: 'Test View',
  } as View;

  const mockApplicationTemplates: ApplicationTemplate[] = [
    {
      id: 'template-1',
      name: 'Template App 1',
      icon: 'template-icon-1.png',
    } as ApplicationTemplate,
    {
      id: 'template-2',
      name: 'Template App 2',
      icon: 'template-icon-2.png',
    } as ApplicationTemplate,
  ];

  const mockApplications: Application[] = [
    {
      id: 'app-1',
      name: 'Application 1',
      url: 'http://app1.com',
      icon: 'app1-icon.png',
      embeddable: true,
      loadInBackground: false,
      applicationTemplateId: null,
    } as Application,
    {
      id: 'app-2',
      name: null,
      url: 'http://app2.com',
      icon: null,
      embeddable: false,
      loadInBackground: true,
      applicationTemplateId: 'template-1',
    } as Application,
  ];

  beforeEach(waitForAsync(() => {
    mockApplicationService = jasmine.createSpyObj('ApplicationService', [
      'getViewApplications',
      'getApplicationTemplates',
      'getApplication',
      'updateApplication',
      'deleteApplication',
    ]);
    mockApplicationService.getViewApplications.and.returnValue(
      of(mockApplications) as any
    );
    mockApplicationService.getApplicationTemplates.and.returnValue(
      of(mockApplicationTemplates) as any
    );
    mockApplicationService.getApplication.and.callFake((id: string) => {
      const app = mockApplications.find((a) => a.id === id);
      return of({ ...app }) as any;
    });
    mockApplicationService.updateApplication.and.returnValue(of(null) as any);
    mockApplicationService.deleteApplication.and.returnValue(of(null) as any);

    mockDialogService = jasmine.createSpyObj('DialogService', ['confirm']);
    mockDialogService.confirm.and.returnValue(of({ confirm: false }) as any);

    TestBed.configureTestingModule({
      declarations: [ViewApplicationsSelectComponent],
      providers: [
        { provide: ApplicationService, useValue: mockApplicationService },
        { provide: DialogService, useValue: mockDialogService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  function createComponent() {
    fixture = TestBed.createComponent(ViewApplicationsSelectComponent);
    component = fixture.componentInstance;
    return { fixture, component };
  }

  it('should create', () => {
    createComponent();
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should load applications when view is provided', () => {
      createComponent();
      component.view = mockView;

      fixture.detectChanges();

      expect(mockApplicationService.getViewApplications).toHaveBeenCalledWith('view-1');
    });

    it('should load application templates on initialization', () => {
      createComponent();
      component.view = mockView;

      fixture.detectChanges();

      expect(mockApplicationService.getApplicationTemplates).toHaveBeenCalled();
    });

    it('should set applications from API response', (done) => {
      createComponent();
      component.view = mockView;

      fixture.detectChanges();

      setTimeout(() => {
        expect(component.applications).toEqual(mockApplications);
        done();
      }, 100);
    });

    it('should set applicationTemplates from API response', (done) => {
      createComponent();
      component.view = mockView;

      fixture.detectChanges();

      setTimeout(() => {
        expect(component.applicationTemplates).toEqual(mockApplicationTemplates);
        done();
      }, 100);
    });

    it('should set isLoading to false initially', () => {
      createComponent();
      component.view = mockView;

      fixture.detectChanges();

      expect(component.isLoading).toBe(false);
    });

    it('should handle missing view', () => {
      createComponent();
      spyOn(console, 'log');

      component.ngOnInit();

      expect(console.log).toHaveBeenCalledWith(
        'The applications select component requires either an view, therefore will be non-functional.'
      );
      expect(mockApplicationService.getViewApplications).not.toHaveBeenCalled();
    });
  });

  describe('Application loading', () => {
    beforeEach(() => {
      createComponent();
      component.view = mockView;
      fixture.detectChanges();
    });

    it('should set isLoading true when updating applications', () => {
      mockApplicationService.getViewApplications.and.returnValue(
        of(mockApplications).pipe(delay(10)) as any
      );

      component.updateApplications();

      expect(component.isLoading).toBe(true);
    });

    it('should call getViewApplications with view ID', () => {
      mockApplicationService.getViewApplications.calls.reset();

      component.updateApplications();

      expect(mockApplicationService.getViewApplications).toHaveBeenCalledWith('view-1');
    });

    it('should set isLoading false after applications load', (done) => {
      component.updateApplications();

      setTimeout(() => {
        expect(component.isLoading).toBe(false);
        done();
      }, 100);
    });

    it('should update applications array', (done) => {
      const newApps = [mockApplications[0]];
      mockApplicationService.getViewApplications.and.returnValue(of(newApps) as any);

      component.updateApplications();

      setTimeout(() => {
        expect(component.applications).toEqual(newApps);
        done();
      }, 100);
    });
  });

  describe('Application property updates', () => {
    beforeEach(() => {
      createComponent();
      component.view = mockView;
      fixture.detectChanges();
    });

    it('should save application name', () => {
      component.saveApplicationName('New Name', 'app-1');

      expect(mockApplicationService.getApplication).toHaveBeenCalledWith('app-1');
      expect(mockApplicationService.updateApplication).toHaveBeenCalled();
    });

    it('should convert empty string to null for application name', () => {
      mockApplicationService.getApplication.and.returnValue(
        of({ ...mockApplications[0] }) as any
      );

      component.saveApplicationName('', 'app-1');

      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith(
        'app-1',
        jasmine.objectContaining({ name: null })
      );
    });

    it('should save application url', () => {
      component.saveApplicationUrl('http://newurl.com', 'app-1');

      expect(mockApplicationService.getApplication).toHaveBeenCalledWith('app-1');
      expect(mockApplicationService.updateApplication).toHaveBeenCalled();
    });

    it('should convert empty string to null for application url', () => {
      mockApplicationService.getApplication.and.returnValue(
        of({ ...mockApplications[0] }) as any
      );

      component.saveApplicationUrl('', 'app-1');

      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith(
        'app-1',
        jasmine.objectContaining({ url: null })
      );
    });

    it('should save application icon', () => {
      component.saveApplicationIcon('new-icon.png', 'app-1');

      expect(mockApplicationService.getApplication).toHaveBeenCalledWith('app-1');
      expect(mockApplicationService.updateApplication).toHaveBeenCalled();
    });

    it('should convert empty string to null for application icon', () => {
      mockApplicationService.getApplication.and.returnValue(
        of({ ...mockApplications[0] }) as any
      );

      component.saveApplicationIcon('', 'app-1');

      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith(
        'app-1',
        jasmine.objectContaining({ icon: null })
      );
    });

    it('should save application embeddable flag', () => {
      const app = { ...mockApplications[0], embeddable: false };

      component.saveApplicationEmbeddable(app);

      expect(mockApplicationService.getApplication).toHaveBeenCalledWith('app-1');
      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith(
        'app-1',
        jasmine.objectContaining({ embeddable: false })
      );
    });

    it('should save application loadInBackground flag', () => {
      const app = { ...mockApplications[0], loadInBackground: true };

      component.saveApplicationLoadInBackground(app);

      expect(mockApplicationService.getApplication).toHaveBeenCalledWith('app-1');
      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith(
        'app-1',
        jasmine.objectContaining({ loadInBackground: true })
      );
    });

    it('should save application template ID', () => {
      const app = { ...mockApplications[0], applicationTemplateId: 'template-1' };

      component.saveApplicationTemplateId(app);

      expect(mockApplicationService.getApplication).toHaveBeenCalledWith('app-1');
      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith(
        'app-1',
        jasmine.objectContaining({ applicationTemplateId: 'template-1' })
      );
    });
  });

  describe('saveApplication', () => {
    beforeEach(() => {
      createComponent();
      component.view = mockView;
      fixture.detectChanges();
    });

    it('should call updateApplication API', () => {
      const app = { ...mockApplications[0] };

      component.saveApplication(app);

      expect(mockApplicationService.updateApplication).toHaveBeenCalledWith('app-1', app);
    });

    it('should reload applications after save', (done) => {
      mockApplicationService.getViewApplications.calls.reset();
      const app = { ...mockApplications[0] };

      component.saveApplication(app);

      setTimeout(() => {
        expect(mockApplicationService.getViewApplications).toHaveBeenCalledWith('view-1');
        done();
      }, 100);
    });

    it('should log success message', (done) => {
      spyOn(console, 'log');
      const app = { ...mockApplications[0] };

      component.saveApplication(app);

      setTimeout(() => {
        expect(console.log).toHaveBeenCalledWith('Application name updated');
        done();
      }, 100);
    });
  });

  describe('deleteViewApplication', () => {
    beforeEach(() => {
      createComponent();
      component.view = mockView;
      fixture.detectChanges();
    });

    it('should open confirm dialog', () => {
      const app = mockApplications[0];

      component.deleteViewApplication(app);

      expect(mockDialogService.confirm).toHaveBeenCalledWith(
        'Delete Application',
        'Are you sure that you want to remove the application Application 1?'
      );
    });

    it('should delete application when confirmed', () => {
      mockDialogService.confirm.and.returnValue(of({ confirm: true }) as any);
      const app = mockApplications[0];

      component.deleteViewApplication(app);

      expect(mockApplicationService.deleteApplication).toHaveBeenCalledWith('app-1');
    });

    it('should not delete application when cancelled', () => {
      mockDialogService.confirm.and.returnValue(of({ confirm: false }) as any);
      const app = mockApplications[0];

      component.deleteViewApplication(app);

      expect(mockApplicationService.deleteApplication).not.toHaveBeenCalled();
    });

    it('should reload applications after delete', (done) => {
      mockDialogService.confirm.and.returnValue(of({ confirm: true }) as any);
      mockApplicationService.getViewApplications.calls.reset();
      const app = mockApplications[0];

      component.deleteViewApplication(app);

      setTimeout(() => {
        expect(mockApplicationService.getViewApplications).toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should log success message after delete', (done) => {
      mockDialogService.confirm.and.returnValue(of({ confirm: true }) as any);
      spyOn(console, 'log');
      const app = mockApplications[0];

      component.deleteViewApplication(app);

      setTimeout(() => {
        expect(console.log).toHaveBeenCalledWith('successfully deleted application');
        done();
      }, 100);
    });
  });

  describe('Helper methods', () => {
    beforeEach(() => {
      createComponent();
      component.view = mockView;
      fixture.detectChanges();
      component.applicationTemplates = mockApplicationTemplates;
    });

    it('should return app name when app.name is present', () => {
      const result = component.getAppName(mockApplications[0]);

      expect(result).toBe('Application 1');
    });

    it('should return template name when app.name is null and template ID is present', () => {
      const result = component.getAppName(mockApplications[1]);

      expect(result).toBe('Template App 1');
    });

    it('should return null when both app.name and template are missing', () => {
      const app = { ...mockApplications[0], name: null, applicationTemplateId: null };

      const result = component.getAppName(app);

      expect(result).toBeNull();
    });

    it('should return null when template ID is present but template not found', () => {
      const app = { ...mockApplications[1], applicationTemplateId: 'unknown-template' };

      const result = component.getAppName(app);

      expect(result).toBeNull();
    });

    it('should return app icon when app.icon is present', () => {
      const result = component.getAppIcon(mockApplications[0]);

      expect(result).toBe('app1-icon.png');
    });

    it('should return template icon when app.icon is null and template ID is present', () => {
      const result = component.getAppIcon(mockApplications[1]);

      expect(result).toBe('template-icon-1.png');
    });

    it('should return null when both app.icon and template are missing', () => {
      const app = { ...mockApplications[0], icon: null, applicationTemplateId: null };

      const result = component.getAppIcon(app);

      expect(result).toBeNull();
    });

    it('should return null when template ID is present but template not found for icon', () => {
      const app = { ...mockApplications[1], applicationTemplateId: 'unknown-template' };

      const result = component.getAppIcon(app);

      expect(result).toBeNull();
    });

    it('should find template by ID', () => {
      const result = component.getTemplate('template-1');

      expect(result).toEqual(mockApplicationTemplates[0]);
    });

    it('should return undefined when template not found', () => {
      const result = component.getTemplate('unknown-template');

      expect(result).toBeUndefined();
    });
  });

  describe('Form controls', () => {
    beforeEach(() => {
      createComponent();
    });

    it('should validate name as required', () => {
      component.nameFormControl.setValue('');

      expect(component.nameFormControl.hasError('required')).toBe(true);
    });

    it('should validate name minimum length', () => {
      component.nameFormControl.setValue('ab');

      expect(component.nameFormControl.hasError('minlength')).toBe(true);
    });

    it('should accept valid name', () => {
      component.nameFormControl.setValue('Valid Name');

      expect(component.nameFormControl.valid).toBe(true);
    });

    it('should validate url as required', () => {
      component.urlFormControl.setValue('');

      expect(component.urlFormControl.hasError('required')).toBe(true);
    });

    it('should accept valid url', () => {
      component.urlFormControl.setValue('http://example.com');

      expect(component.urlFormControl.valid).toBe(true);
    });

    it('should validate icon as required', () => {
      component.iconFormControl.setValue('');

      expect(component.iconFormControl.hasError('required')).toBe(true);
    });

    it('should accept valid icon', () => {
      component.iconFormControl.setValue('icon.png');

      expect(component.iconFormControl.valid).toBe(true);
    });
  });
});
