import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';

import { PrelimsTestSeriesComponent } from './prelims-test-series.component';
import { QuestionUsageInfoDialogComponent } from '../../../shared/components/question-usage-info-dialog/question-usage-info-dialog.component';

describe('PrelimsTestSeriesComponent', () => {
  let component: PrelimsTestSeriesComponent;
  let fixture: ComponentFixture<PrelimsTestSeriesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrelimsTestSeriesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrelimsTestSeriesComponent);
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

  it('validates rich-text description content instead of its HTML markup', () => {
    const description = component.testSeriesForm.get('description')!;

    description.setValue('<p>&nbsp;</p>');
    expect(description.hasError('required')).toBe(true);

    description.setValue('<p>abc</p>');
    expect(description.hasError('minlength')).toBe(true);

    description.setValue('<p>abcdefghij</p>');
    expect(description.valid).toBe(true);
  });

  it('tracks the shared question selection for the series', () => {
    component.toggleSeriesQuestion('question-1', true);
    component.toggleSeriesQuestion('question-2', true);

    expect(component.selectedSeriesQuestionIds).toEqual(['question-1', 'question-2']);

    component.toggleSeriesQuestion('question-1', false);
    expect(component.selectedSeriesQuestionIds).toEqual(['question-2']);
  });

  it('shows an informational usage dialog when a question is selected', () => {
    component.questionBank.state.set({
      ...component.questionBank.emptyState(),
      questions: [{ id: 'question-1', kind: 'PRELIMS', en: 'Question' }]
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
      questions: [{ id: 'question-1', kind: 'PRELIMS', en: 'Question' }]
    });
    spyOn(component, 'usedInTests').and.returnValue([]);
    const openDialog = spyOn(TestBed.inject(MatDialog), 'open');

    component.toggleSeriesQuestion('question-1', true);

    expect(openDialog).not.toHaveBeenCalled();
    expect(component.selectedSeriesQuestionIds).toContain('question-1');
  });
});
