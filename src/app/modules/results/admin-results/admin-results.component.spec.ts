import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../shared/services/auth.service';
import { TestService } from '../../../shared/services/test.service';

import { AdminResultsComponent } from './admin-results.component';

describe('AdminResultsComponent', () => {
  let component: AdminResultsComponent;
  let fixture: ComponentFixture<AdminResultsComponent>;
  let testService: jasmine.SpyObj<TestService>;

  beforeEach(async () => {
    testService = jasmine.createSpyObj<TestService>('TestService', [
      'getAllTests',
      'getAllResults',
      'getTestResults',
      'getTestAnalytics'
    ]);
    testService.getAllTests.and.returnValue(of([]));
    testService.getAllResults.and.returnValue(of([
      {
        _id: 'result-older',
        test: { _id: 'test-1', title: 'Recent test' },
        student: { _id: 'student-1', fullName: 'Test Student', email: 'student@example.com' },
        score: 7,
        totalMarks: 10,
        percentage: 70,
        submittedAt: '2026-11-26T09:00:00.000Z',
        timeTaken: 320
      },
      {
        _id: 'result-newer',
        test: { _id: 'test-1', title: 'Recent test' },
        student: { _id: 'student-2', fullName: 'Another Student', email: 'another@example.com' },
        score: 8,
        totalMarks: 10,
        percentage: '80.00',
        submittedAt: '2026-11-26T10:00:00.000Z',
        timeTaken: 300
      }
    ]));
    testService.getTestResults.and.returnValue(of([]));
    testService.getTestAnalytics.and.returnValue(of({
      testTitle: '',
      totalStudents: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      averageTime: 0,
      questionStats: []
    }));

    await TestBed.configureTestingModule({
      imports: [AdminResultsComponent],
      providers: [
        { provide: TestService, useValue: testService },
        { provide: AuthService, useValue: {} },
        { provide: ActivatedRoute, useValue: { queryParams: of({}) } },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads recent results without requiring a test filter', () => {
    expect(testService.getAllResults).toHaveBeenCalled();
    expect(component.selectedTestId()).toBe('');
    expect(component.rankings().map(result => result._id)).toEqual(['result-newer', 'result-older']);
  });
});
