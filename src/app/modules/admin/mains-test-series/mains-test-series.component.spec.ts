import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';

import { MainsTestSeriesComponent } from './mains-test-series.component';
import { QuestionUsageInfoDialogComponent } from '../../../shared/components/question-usage-info-dialog/question-usage-info-dialog.component';

describe('MainsTestSeriesComponent', () => {
  let component: MainsTestSeriesComponent;
  let fixture: ComponentFixture<MainsTestSeriesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MainsTestSeriesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MainsTestSeriesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('formats test times with AM/PM', () => {
    expect(component.formatTestTime('09:00')).toBe('09:00 AM');
    expect(component.formatTestTime('13:15')).toBe('01:15 PM');
    expect(component.formatTestTime('12:00')).toBe('12:00 PM');
    expect(component.formatTestTime('00:30')).toBe('12:30 AM');
  });

  it('tracks the shared Mains question selection for the series', () => {
    component.toggleSeriesQuestion('question-1', true);
    component.toggleSeriesQuestion('question-2', true);

    expect(component.selectedSeriesQuestionIds).toEqual(['question-1', 'question-2']);

    component.toggleSeriesQuestion('question-1', false);
    expect(component.selectedSeriesQuestionIds).toEqual(['question-2']);
  });

  it('shows an informational usage dialog when a question is selected', () => {
    component.questionBank.state.set({
      ...component.questionBank.emptyState(),
      questions: [{ id: 'question-1', kind: 'MAINS', en: 'Question' }]
    });
    spyOn(component, 'usedInTests').and.returnValue(['Test: Sample', 'Test Series: Sample Series']);
    const openDialog = spyOn(TestBed.inject(MatDialog), 'open');

    component.toggleSeriesQuestion('question-1', true);

    expect(openDialog).toHaveBeenCalledWith(
      QuestionUsageInfoDialogComponent,
      jasmine.objectContaining({ data: { usages: ['Test: Sample', 'Test Series: Sample Series'] } })
    );
    expect(component.selectedSeriesQuestionIds).toContain('question-1');
  });

  it('does not open a dialog for an unused question', () => {
    component.questionBank.state.set({
      ...component.questionBank.emptyState(),
      questions: [{ id: 'question-1', kind: 'MAINS', en: 'Question' }]
    });
    spyOn(component, 'usedInTests').and.returnValue([]);
    const openDialog = spyOn(TestBed.inject(MatDialog), 'open');

    component.toggleSeriesQuestion('question-1', true);

    expect(openDialog).not.toHaveBeenCalled();
    expect(component.selectedSeriesQuestionIds).toContain('question-1');
  });
});
