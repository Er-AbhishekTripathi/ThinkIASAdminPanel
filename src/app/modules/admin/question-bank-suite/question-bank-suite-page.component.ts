import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import 'mathlive';
import { MathfieldElement } from 'mathlive';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, HostListener, inject, signal, TemplateRef, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { RichEditorComponent } from '../../../rich-editor/rich-editor.component';
import { RichViewComponent } from '../../../rich-editor/rich-view.component';
import { RichEditorUploadService } from '../../../rich-editor/rich-editor-upload.service';
import { TestService } from '../../../shared/services/test.service';
import { ReopenExamDialogComponent } from '../../tests/reopen-exam-dialog/reopen-exam-dialog.component';
import { QuestionUsageInfoDialogComponent } from '../../../shared/components/question-usage-info-dialog/question-usage-info-dialog.component';
import { TestSeriesIntroductionDialogComponent } from '../../../shared/components/test-series-introduction-dialog/test-series-introduction-dialog.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';
import { environment } from '../../../../environment/environment';
import { interval } from 'rxjs';
import {
  QbankKind,
  QbankMasters,
  QbankNamedMaster,
  QbankQuestion,
  QbankTag,
  QbankTest,
  QuestionPaperInstructionConfig,
  QuestionBankSuiteStateService
} from './question-bank-suite-state.service';
import { FeatureKey, isEssayName, isQualifyingName, withoutEssayNames } from './essay-types';
import { featureFromUrl } from './feature-hub';
import { FeatureHubTabsComponent } from './feature-hub-tabs.component';
import { AuthService } from '../../../shared/services/auth.service';
import { LanguageService } from '../../../shared/i18n/language.service';

MathfieldElement.fontsDirectory = '/assets/mathlive/fonts';

type MasterTab = 'exams' | 'subjects' | 'papers' | 'optionals' | 'directives';

interface ParsedImportQuestion {
  number: number;
  language: 'en' | 'hi';
  question: QbankQuestion;
}

interface QuestionUsageSummary {
  total: number;
  fresh: number;
  used: number;
  reused: number;
}

interface QuestionGroupSummary {
  name: string;
  total: number;
  fresh: number;
  used: number;
}

interface TestSeriesContext {
  seriesId: string;
  slotId: string;
  title: string;
  exam: string;
  start: string;
  duration: number;
}

function isEssayPaper(value?: string): boolean {
  return isEssayName(value);
}

function createQuestion(kind: QbankKind, masters: QbankMasters): QbankQuestion {
  return {
    id: '',
    kind,
    contentType: 'text',
    en: '',
    hi: '',
    formulaLatex: '',
    options: [],
    optionsHi: [],
    optionFormulas: [],
    correct: '',
    exam: masters.exams[0] || '',
    subject: masters.subjects[0] || '',
    source: 'Own',
    difficulty: 'Medium',
    paper: kind === 'MAINS' ? masters.papers[0]?.name || '' : '',
    topic: '',
    marks: kind === 'MAINS' ? 15 : 2,
    optSubject: '',
    optPaper: 'Paper-I',
    tags: []
  };
}

@Component({
  selector: 'app-question-bank-suite-page',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatButtonModule, MatDialogModule, MatSnackBarModule, CKEditorModule, RichEditorComponent, RichViewComponent, FeatureHubTabsComponent, TranslatePipe],
  templateUrl: './question-bank-suite-page.component.html',
  styleUrl: './question-bank-suite-page.component.css'
})
export class QuestionBankSuitePageComponent {
  readonly store = inject(QuestionBankSuiteStateService);
  readonly language = inject(LanguageService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly testService = inject(TestService);
  private readonly http = inject(HttpClient);
  private readonly richEditorUpload = inject(RichEditorUploadService);
  readonly uploadEditorImage = (file: File): Promise<string> => this.richEditorUpload.upload(file);
  @ViewChild('questionEditorDialog') private questionEditorDialog!: TemplateRef<unknown>;
  private questionDialogRef?: MatDialogRef<unknown>;
  readonly Editor = ClassicEditor;
  readonly editorConfig = {
    toolbar: [
      'heading', '|', 'bold', 'italic', '|',
      'bulletedList', 'numberedList', '|', 'insertTable', 'blockQuote', '|', 'undo', 'redo'
    ],
    table: {
      contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells']
    }
  };

  readonly page = signal('dashboard');
  readonly kind = signal<QbankKind>('PRELIMS');
  readonly featureKey = signal<FeatureKey>('prelims');
  readonly paperScope = signal('');
  readonly essayType = signal('');
  readonly testId = signal('');
  readonly masterTab = signal<MasterTab>('exams');
  readonly testSeriesContext = signal<TestSeriesContext | null>(null);
  readonly questionExamUsage = computed(() => {
    const examsByQuestion = new Map<string, string[]>();
    for (const test of this.store.tests()) {
      if (test.status === 'draft') continue;
      for (const questionId of new Set(test.questionIds)) {
        const key = `${test.kind}:${questionId}`;
        const exams = examsByQuestion.get(key) || [];
        if (test.exam && !exams.includes(test.exam)) {
          exams.push(test.exam);
          examsByQuestion.set(key, exams);
        }
      }
    }
    return examsByQuestion;
  });
  readonly externalTestUsage = signal<Map<string, string[]>>(new Map());

  questionSearch = '';
  questionExamFilter = '';
  questionSubjectFilter = '';
  questionPaperFilter = '';
  questionTagFilter = '';
  testPickerSearch = '';
  testPickerExamFilter = '';
  testPickerSubjectFilter = '';
  testPickerPaperFilter = '';
  testPickerTagFilter = '';
  testSearch = '';
  testExamFilter = '';
  testStatusFilter = '';
  testPaperFilter = '';
  testOptionalFilter = '';
  questionError = '';
  questionDraft = createQuestion('PRELIMS', this.store.emptyState().masters);
  selectedQuestionIds = new Set<string>();
  optionsText = '';
  optionsHindiText = '';
  optionFormulasText: string[] = [];
  tagsText = '';
  selectedQuestionTags: string[] = [];
  questionTagSearch = '';
  questionTagDropdownOpen = false;
  tagDraft = { category: '', subCategory: '', topic: '' };
  editingTagPath: string | null = null;
  tagFormVisible = false;
  tagError = '';
  tagNotice = '';
  testDraft: QbankTest | null = null;
  paperInstructionsDraft: QuestionPaperInstructionConfig | null = null;
  paperInstructionsLoading = false;
  paperInstructionsError = '';
  reopeningTestId = signal<string | null>(null);
  private paperInstructionsRequestId = 0;
  editorKey = '';
  importText = '';
  englishImportText = '';
  hindiImportText = '';
  importPreview: QbankQuestion[] = [];
  duplicateImportCount = 0;
  importMessage = '';
  importError = '';
  importFileName = '';
  newMasterName = '';
  newMasterType = 'GS';
  backupMessage = '';
  backupError = '';

  constructor() {
    interval(30_000).pipe(takeUntilDestroyed()).subscribe(() => this.completeExpiredTests());

    this.route.data.subscribe(data => {
      this.page.set(typeof data['page'] === 'string' ? data['page'] : 'dashboard');
      const kind = data['kind'] === 'MAINS' ? 'MAINS' : 'PRELIMS';
      if (this.kind() !== kind) this.selectedQuestionIds = new Set();
      this.kind.set(kind);
      this.applyPaperScope();
      this.applyFeatureKey(data);
    });
    this.route.paramMap.subscribe(params => {
      this.testId.set(params.get('id') || '');
      const tab = params.get('tab');
      this.masterTab.set(this.isMasterTab(tab) ? tab : 'exams');
    });
    this.route.queryParamMap.subscribe(params => {
      const seriesId = params.get('seriesId');
      this.testSeriesContext.set(seriesId ? {
        seriesId,
        slotId: params.get('slotId') || '',
        title: params.get('seriesTitle') || '',
        exam: params.get('exam') || '',
        start: params.get('start') || '',
        duration: Number(params.get('duration')) || 30
      } : null);
      this.applyPaperScope();
      this.applyFeatureKey(this.route.snapshot.data);
    });

    effect(() => {
      const state = this.store.state();
      if (state) this.completeExpiredTests();
      const page = this.page();
      const kind = this.kind();
      const id = this.testId();
      const seriesContext = this.testSeriesContext();
      const contextKey = seriesContext
        ? `${seriesContext.seriesId}:${seriesContext.slotId}:${seriesContext.exam}:${seriesContext.start}`
        : '';
      const key = `${page}:${kind}:${id}:${this.featureKey()}:${contextKey}`;
      if (!state || page !== 'test-editor' || key === this.editorKey) return;
      this.editorKey = key;
      this.initializeTestDraft(id, kind, state.tests, state.masters, seriesContext);
    });
    this.loadExternalTestUsage('pre');
    this.loadExternalTestUsage('mains');
  }

  private loadExternalTestUsage(kind: 'pre' | 'mains'): void {
    const seriesType = kind === 'pre' ? 'prelims-ts' : 'mains-ts';
    this.http.get<{ data?: Array<Record<string, unknown>> }>(
      `${environment.apiUrl}/${seriesType}/admin`,
      { params: { limit: 100 } }
    ).subscribe({
      next: response => {
        const seriesList = Array.isArray(response?.data)
          ? response.data
          : [];
        const usage = new Map<string, string[]>(this.externalTestUsage());

        for (const series of seriesList) {
          const defaultName = `${kind === 'pre' ? 'Prelims' : 'Mains'} Test Series`;
          const seriesName = this.language.content(
            typeof series['name'] === 'string' ? series['name'] : defaultName,
            typeof series['nameHi'] === 'string' ? series['nameHi'] : ''
          );
          const testDates = Array.isArray(series['testDates'])
            ? series['testDates'] as Array<Record<string, unknown>>
            : [];

          for (const testDate of testDates) {
            const exam = testDate['exam'];
            if (!exam || typeof exam !== 'object') continue;
            const examRecord = exam as Record<string, unknown>;
            const questionIds = examRecord['questionUids'];
            if (!Array.isArray(questionIds)) continue;
            const label = `Test Series: ${seriesName}`;

            for (const questionId of questionIds) {
              if (typeof questionId !== 'string') continue;
              const labels = usage.get(questionId) || [];
              if (!labels.includes(label)) labels.push(label);
              usage.set(questionId, labels);
            }
          }
        }

        this.externalTestUsage.set(usage);
      },
      error: error => console.error(`Unable to load ${kind} test-series question usage:`, error)
    });
  }

  questionsForKind(): QbankQuestion[] {
    const query = this.questionSearch.trim().toLowerCase();
    return this.store.questions().filter(question =>
      !question.deleted &&
      question.kind === this.kind() &&
      this.matchesQuestionScope(question) &&
      (!this.questionExamFilter || question.exam === this.questionExamFilter) &&
      (!this.questionSubjectFilter || question.subject === this.questionSubjectFilter) &&
      (!this.questionPaperFilter || question.paper === this.questionPaperFilter) &&
      (!this.questionTagFilter || question.tags?.includes(this.questionTagFilter)) &&
      (!query || `${this.plainQuestionText(question.en)} ${this.plainQuestionText(question.hi || '')} ${question.exam || ''} ${question.subject || ''} ${(question.tags || []).join(' ')}`
        .toLowerCase().includes(query))
    ).sort((left, right) => Number(this.hasHighlightedTag(right)) - Number(this.hasHighlightedTag(left)));
  }

  questionFilterValues(field: 'exam' | 'subject' | 'paper' | 'tag'): string[] {
    const values = new Set<string>();
    for (const question of this.store.questions()) {
      if (question.deleted || question.kind !== this.kind() || !this.matchesQuestionScope(question)) continue;
      if (field === 'tag') {
        for (const tag of question.tags || []) {
          if (tag.trim()) values.add(tag.trim());
        }
      } else {
        const value = question[field];
        if (typeof value === 'string' && value.trim()) values.add(value.trim());
      }
    }
    return [...values].sort((left, right) => left.localeCompare(right));
  }

  clearQuestionFilters(): void {
    this.questionSearch = '';
    this.questionExamFilter = '';
    this.questionSubjectFilter = '';
    this.questionPaperFilter = '';
    this.questionTagFilter = '';
  }

  hasHighlightedTag(question: QbankQuestion): boolean {
    return (question.tags || []).some(tag => this.isHighlightedTag(tag));
  }

  isHighlightedTag(tag: string): boolean {
    return tag.trim().replace(/^#/, '').toLowerCase() === 'history/rigvedic period';
  }

  testsForKind(): QbankTest[] {
    const query = this.testSearch.trim().toLowerCase();
    return this.store.tests().filter(test =>
      test.kind === this.kind() &&
      (this.testStatusFilter ? test.status === this.testStatusFilter : test.status !== 'completed') &&
      (!query || `${test.title} ${test.titleHi || ''} ${test.exam} ${test.subject} ${test.paper || ''}`.toLowerCase().includes(query)) &&
      (!this.testExamFilter || test.exam === this.testExamFilter) &&
      this.matchesTestScope(test) &&
      (!this.testPaperFilter || test.paper === this.testPaperFilter) &&
      (!this.testOptionalFilter || test.optionalSubject === this.testOptionalFilter)
    );
  }

  descriptionFor(test: QbankTest): string {
    const description = this.language.content(test.description, test.descriptionHi);
    return description || this.language.text('No description added.');
  }

  titleFor(test: QbankTest): string {
    return this.language.content(test.title, test.titleHi);
  }

  private completeExpiredTests(): void {
    const now = Date.now();
    const expiredIds = new Set(this.store.tests()
      .filter(test => test.status === 'live' && test.end && Date.parse(test.end) <= now)
      .map(test => test.id));
    if (!expiredIds.size) return;

    this.store.update(state => {
      state.tests.forEach(test => {
        if (expiredIds.has(test.id) && test.status === 'live') test.status = 'completed';
      });
    });
  }

  countQuestions(kind: QbankKind): number {
    return this.store.questions().filter(question => question.kind === kind && !question.deleted).length;
  }

  countTests(kind: QbankKind): number {
    return this.store.tests().filter(test => test.kind === kind).length;
  }

  questionUsageSummary(kind: QbankKind): QuestionUsageSummary {
    const questions = this.questionsForKindValue(kind);
    const usage = this.questionUsageCounts(kind);
    const used = questions.filter(question => (usage.get(question.id) || 0) > 0).length;
    return {
      total: questions.length,
      fresh: questions.length - used,
      used,
      reused: questions.filter(question => (usage.get(question.id) || 0) > 1).length
    };
  }

  usedInExams(question: QbankQuestion): string[] {
    return this.questionExamUsage().get(`${question.kind}:${question.id}`) || [];
  }

  usedInTests(question: QbankQuestion): string[] {
    const labels: string[] = [];

    for (const test of this.store.tests()) {
      if (test.kind !== question.kind) continue;
      if (!test.questionIds.includes(question.id)) continue;

      const prefix = test.status === 'draft' ? 'Draft ' : '';
      const title = this.titleFor(test);
      const label = test.seriesId
        ? `${prefix}Test Series: ${title || test.id}`
        : `${prefix}Test: ${title || test.id}`;
      if (!labels.includes(label)) labels.push(label);
    }

    for (const label of this.externalTestUsage().get(question.id) || []) {
      if (!labels.includes(label)) labels.push(label);
    }

    return labels;
  }

  allQuestionUsages(question: QbankQuestion): string[] {
    const usages: string[] = [];
    for (const exam of this.usedInExams(question)) {
      const label = `Used in ${exam}`;
      if (!usages.includes(label)) usages.push(label);
    }
    for (const test of this.usedInTests(question)) {
      if (!usages.includes(test)) usages.push(test);
    }
    return usages;
  }

  questionExamSummary(kind: QbankKind): QuestionGroupSummary[] {
    return this.questionGroupSummary(kind, question => question.exam || 'Unassigned');
  }

  questionPaperSummary(kind: QbankKind): QuestionGroupSummary[] {
    return this.questionGroupSummary(kind, question => question.paper || 'Unassigned');
  }

  private questionsForKindValue(kind: QbankKind): QbankQuestion[] {
    return this.store.questions().filter(question => question.kind === kind && !question.deleted);
  }

  private questionUsageCounts(kind: QbankKind): Map<string, number> {
    const counts = new Map<string, number>();
    for (const test of this.store.tests()) {
      if (test.kind !== kind || test.status === 'draft') continue;
      for (const questionId of new Set(test.questionIds)) {
        counts.set(questionId, (counts.get(questionId) || 0) + 1);
      }
    }
    return counts;
  }

  private questionGroupSummary(
    kind: QbankKind,
    groupName: (question: QbankQuestion) => string
  ): QuestionGroupSummary[] {
    const usage = this.questionUsageCounts(kind);
    const groups = new Map<string, QuestionGroupSummary>();
    for (const question of this.questionsForKindValue(kind)) {
      const name = groupName(question);
      const group = groups.get(name) || { name, total: 0, fresh: 0, used: 0 };
      group.total++;
      if ((usage.get(question.id) || 0) > 0) group.used++;
      else group.fresh++;
      groups.set(name, group);
    }
    return Array.from(groups.values()).sort((left, right) => left.name.localeCompare(right.name));
  }

  beginQuestion(question?: QbankQuestion): void {
    const masters = this.store.masters() || this.store.emptyState().masters;
    this.questionError = '';
    this.questionDraft = question
      ? {
          ...question,
          en: this.toEditorHtml(question.en),
          hi: this.toEditorHtml(question.hi || ''),
          options: [...(question.options || [])],
          optionsHi: [...(question.optionsHi || [])],
          optionFormulas: [...(question.optionFormulas || [])],
          tags: [...(question.tags || [])]
        }
      : this.withScopedPaper(createQuestion(this.kind(), masters));
    this.optionsText = (this.questionDraft.options || []).join('\n');
    this.optionsHindiText = (this.questionDraft.optionsHi || []).join('\n');
    this.optionFormulasText = Array.from(
      { length: Math.max(4, this.questionDraft.options?.length || 0) },
      (_, index) => this.questionDraft.optionFormulas?.[index] || ''
    );
    this.selectedQuestionTags = [...(this.questionDraft.tags || [])];
    this.questionTagSearch = '';
    this.questionTagDropdownOpen = false;
    this.tagsText = '';
    this.questionDialogRef?.close();
    const dialogRef = this.dialog.open(this.questionEditorDialog, {
      width: '920px',
      maxWidth: 'calc(100vw - 32px)',
      maxHeight: '90vh',
      panelClass: 'qbank-question-editor-dialog',
      ariaLabelledBy: 'question-editor-title'
    });
    this.questionDialogRef = dialogRef;
    dialogRef.afterClosed().subscribe(() => {
      if (this.questionDialogRef === dialogRef) this.questionDialogRef = undefined;
    });
  }

  cancelQuestion(): void {
    this.questionDialogRef?.close();
    this.questionError = '';
    this.selectedQuestionTags = [];
    this.questionTagSearch = '';
    this.questionTagDropdownOpen = false;
    this.tagsText = '';
    this.optionsText = '';
    this.optionsHindiText = '';
    this.optionFormulasText = [];
  }

  updateQuestionFormula(event: Event): void {
    const target = event.target;
    if (target instanceof MathfieldElement) {
      this.questionDraft.formulaLatex = target.value;
    }
  }

  updateOptionFormula(index: number, event: Event): void {
    const target = event.target;
    if (!(target instanceof MathfieldElement)) return;
    const formulas = [...this.optionFormulasText];
    formulas[index] = target.value;
    this.optionFormulasText = formulas;
  }

  saveQuestion(): void {
    const englishHtml = this.questionDraft.en.trim();
    const english = this.plainQuestionText(englishHtml).trim();
    const hindiHtml = this.questionDraft.hi?.trim() || '';
    const optionLines = this.optionsText.split(/\r?\n/).map(option => option.trim());
    const optionsHi = this.optionsHindiText.split(/\r?\n/).map(option => option.trim());
    const contentType = this.questionDraft.contentType === 'math' ? 'math' : 'text';
    const optionFormulas = this.optionFormulasText.map(formula => formula.trim());
    const mathOptionCount = Math.max(
      optionLines.reduce((last, option, index) => option ? index + 1 : last, 0),
      optionFormulas.reduce((last, formula, index) => formula ? index + 1 : last, 0)
    );
    const options = contentType === 'math'
      ? optionLines.slice(0, mathOptionCount)
      : optionLines.filter(Boolean);
    const savedOptionFormulas = contentType === 'math'
      ? options.map((_, index) => optionFormulas[index] || '')
      : [];
    const filledOptionCount = options.filter((option, index) => option || savedOptionFormulas[index]).length;
    const correctIndex = 'ABCD'.indexOf(this.questionDraft.correct || '');
    const correctOptionExists = correctIndex >= 0 &&
      correctIndex < options.length &&
      Boolean(options[correctIndex] || savedOptionFormulas[correctIndex]);
    while (optionsHi.length && !optionsHi[optionsHi.length - 1]) optionsHi.pop();
    this.questionError = '';
    if (contentType === 'math' && !this.questionDraft.formulaLatex?.trim()) {
      this.questionError = 'Enter the mathematics question.';
      return;
    }
    if (contentType === 'text' && !english) {
      this.questionError = 'Enter the English question text.';
      return;
    }
    if (this.kind() === 'PRELIMS' && (
      filledOptionCount < 2 ||
      !correctOptionExists ||
      (contentType === 'math' && options.some((option, index) => !option && !savedOptionFormulas[index]))
    )) {
      this.questionError = 'Add at least two options and choose the correct option.';
      return;
    }
    const existingId = this.questionDraft.id;
    const saved: QbankQuestion = {
      ...this.questionDraft,
      id: existingId || this.newId(),
      kind: this.kind(),
      contentType,
      paper: this.scopedPaper(this.questionDraft.paper),
      subject: this.scopedSubject(this.questionDraft.subject),
      feature: this.featureKey(),
      en: englishHtml,
      hi: this.plainQuestionText(hindiHtml).trim() ? hindiHtml : '',
      formulaLatex: contentType === 'math' ? this.questionDraft.formulaLatex?.trim() || '' : '',
      options,
      optionsHi,
      optionFormulas: savedOptionFormulas,
      tags: [...new Set([
        ...this.selectedQuestionTags,
        ...this.tagsText.split(',').map(tag => tag.trim()).filter(Boolean)
      ])],
      created: this.questionDraft.created || Date.now()
    };
    this.store.update(state => {
      const index = state.questions.findIndex(question => existingId !== '' && question.id === existingId);
      if (index >= 0) state.questions[index] = saved;
      else state.questions.unshift(saved);
    });
    if (this.page() === 'test-editor' && this.testDraft && !this.isTestFrozen()) {
      const selected = new Set(this.testDraft.questionIds);
      selected.add(saved.id);
      this.testDraft = { ...this.testDraft, questionIds: [...selected] };
    }
    this.snackBar.open(
      existingId ? 'Question updated successfully.' : 'Question created successfully.',
      'Close',
      { duration: 4000 }
    );
    this.questionDialogRef?.close();
    this.selectedQuestionTags = [];
    this.questionTagSearch = '';
    this.questionTagDropdownOpen = false;
    this.tagsText = '';
    this.optionsText = '';
    this.optionsHindiText = '';
    this.optionFormulasText = [];
  }

  deleteQuestion(question: QbankQuestion): void {
    if (this.isQuestionUsed(question)) {
      window.alert('This question is used by a test. Remove it from the test before deleting it.');
      return;
    }
    if (!window.confirm('Delete this question? It will be hidden from the question bank.')) return;
    this.store.update(state => {
      const current = state.questions.find(item => item.id === question.id);
      if (current) current.deleted = true;
    });
    const selected = new Set(this.selectedQuestionIds);
    selected.delete(question.id);
    this.selectedQuestionIds = selected;
  }

  toggleQuestionSelection(questionId: string, checked: boolean): void {
    const selected = new Set(this.selectedQuestionIds);
    if (checked) selected.add(questionId);
    else selected.delete(questionId);
    this.selectedQuestionIds = selected;
  }

  allVisibleQuestionsSelected(): boolean {
    const questions = this.questionsForKind();
    return questions.length > 0 && questions.every(question => this.selectedQuestionIds.has(question.id));
  }

  someVisibleQuestionsSelected(): boolean {
    const questions = this.questionsForKind();
    return questions.some(question => this.selectedQuestionIds.has(question.id)) &&
      !this.allVisibleQuestionsSelected();
  }

  toggleVisibleQuestionSelection(checked: boolean): void {
    const selected = new Set(this.selectedQuestionIds);
    for (const question of this.questionsForKind()) {
      if (checked) selected.add(question.id);
      else selected.delete(question.id);
    }
    this.selectedQuestionIds = selected;
  }

  selectedQuestionCount(): number {
    return this.questionsForKindValue(this.kind())
      .filter(question => this.selectedQuestionIds.has(question.id)).length;
  }

  deleteSelectedQuestions(): void {
    const selected = this.questionsForKindValue(this.kind())
      .filter(question => this.selectedQuestionIds.has(question.id));
    if (!selected.length) {
      this.selectedQuestionIds = new Set();
      return;
    }

    const deletable = selected.filter(question => !this.isQuestionUsed(question));
    const skippedCount = selected.length - deletable.length;
    if (!deletable.length) {
      window.alert('Selected questions are used by tests. Remove them from the tests before deleting.');
      return;
    }

    const skippedMessage = skippedCount
      ? ` ${skippedCount} question(s) used by tests will be kept.`
      : '';
    if (!window.confirm(`Delete ${deletable.length} selected question(s)? They will be hidden from the question bank.${skippedMessage}`)) {
      return;
    }

    const deleteIds = new Set(deletable.map(question => question.id));
    this.store.update(state => {
      for (const question of state.questions) {
        if (deleteIds.has(question.id)) question.deleted = true;
      }
    });
    this.selectedQuestionIds = new Set();
    const deletedMessage = `${deletable.length} question(s) deleted.`;
    const resultMessage = skippedCount
      ? `${deletedMessage} ${skippedCount} used question(s) were kept.`
      : deletedMessage;
    this.snackBar.open(resultMessage, 'Close', { duration: 5000 });
  }

  private isQuestionUsed(question: QbankQuestion): boolean {
    return this.store.tests().some(test => test.questionIds.includes(question.id));
  }

  createTest(): void {
    this.router.navigate(this.testEditorRoute('new'));
  }

  editTest(test: QbankTest): void {
    this.router.navigate(this.testEditorRoute(test.id));
  }

  initializeTestDraft(
    id: string,
    kind: QbankKind,
    tests: QbankTest[],
    masters: QbankMasters,
    seriesContext: TestSeriesContext | null = null
  ): void {
    this.paperInstructionsRequestId++;
    this.paperInstructionsDraft = null;
    this.paperInstructionsError = '';
    if (id === 'new') {
      const duration = seriesContext?.duration || (kind === 'PRELIMS' ? 30 : 180);
      this.testDraft = {
        id: '',
        kind,
        title: seriesContext?.title || '',
        titleHi: '',
        exam: seriesContext?.exam || masters.exams[0] || '',
        paper: this.defaultPaperForFeature(kind),
        subject: this.defaultSubjectForFeature(),
        optionalSubject: this.featureKey() === 'optional' ? (this.store.masters()?.optionals?.[0]?.name || '') : '',
        optionalPaper: this.featureKey() === 'optional' ? 'Paper-I' : '',
        questionPaperPDF: '',
        questionPaperPDFHi: '',
        description: '',
        descriptionHi: '',
        intro: '',
        introHi: '',
        introFontSize: 18,
        start: seriesContext?.start || '',
        end: seriesContext?.start ? this.addMinutesToLocalDateTime(seriesContext.start, duration) : '',
        duration,
        marksPerQ: kind === 'PRELIMS' ? 2 : 10,
        negMarks: kind === 'PRELIMS' ? 0.66 : 0,
        status: 'draft',
        questionIds: []
      };
      this.loadPaperInstructions();
      return;
    }

    const test = tests.find(item => item.id === id);
    if (!test) {
      this.testDraft = null;
      this.paperInstructionsLoading = false;
      return;
    }
    this.testDraft = {
      ...test,
      questionIds: [...(test.questionIds || [])],
      intro: test.intro ?? test.introPage ?? '',
      introHi: test.introHi ?? test.introPageHi ?? ''
    };
    this.loadPaperInstructions();
  }

  private loadPaperInstructions(): void {
    const requestId = ++this.paperInstructionsRequestId;
    this.paperInstructionsLoading = true;
    this.paperInstructionsError = '';
    this.http.get<QuestionPaperInstructionConfig>(`${environment.apiUrl}/pdf/question-paper-instructions`, {
      withCredentials: true
    }).subscribe({
      next: instructions => {
        if (requestId !== this.paperInstructionsRequestId) return;
        this.paperInstructionsDraft = {
          en: { ...instructions.en },
          hi: { ...instructions.hi }
        };
        this.paperInstructionsLoading = false;
      },
      error: (error: any) => {
        if (requestId !== this.paperInstructionsRequestId) return;
        console.error('Unable to load question-paper instructions:', error);
        this.paperInstructionsError = error.error?.message || 'Unable to load question-paper instructions.';
        this.paperInstructionsLoading = false;
      }
    });
  }

  saveTest(): void {
    const draft = this.testDraft;
    if (!draft) return;
    if (!draft.title.trim()) {
      this.snackBar.open('Enter an English test title before saving.', 'Close', { duration: 4000 });
      return;
    }

    if (this.isTestFrozen()) {
      if (!draft.id) return;
      if (!this.store.tests().some(test => test.id === draft.id)) {
        this.snackBar.open('This test is no longer in QBank. Reload before saving.', 'Close', { duration: 5000 });
        return;
      }

      this.store.update(state => {
        const index = state.tests.findIndex(test => test.id === draft.id);
        if (index >= 0) {
          state.tests[index] = {
            ...state.tests[index],
            title: draft.title.trim(),
            titleHi: draft.titleHi?.trim() || '',
            description: draft.description || '',
            descriptionHi: draft.descriptionHi || ''
          };
        }
      });
      return;
    }

    const id = draft.id || this.newId();
    const seriesContext = this.testSeriesContext();
    const saved = {
      ...draft,
      id,
      kind: this.kind(),
      title: draft.title.trim(),
      titleHi: draft.titleHi?.trim() || '',
      paper: this.scopedPaper(draft.paper),
      subject: this.scopedSubject(draft.subject),
      feature: this.featureKey(),
      ...(this.featureKey() === 'optional'
        ? {}
        : { optionalSubject: '', optionalPaper: '' }),
      ...(seriesContext ? { seriesId: seriesContext.seriesId, seriesSlotId: seriesContext.slotId } : {})
    };
    this.store.update(state => {
      const index = state.tests.findIndex(test => test.id === id);
      if (index >= 0) state.tests[index] = saved;
      else state.tests.unshift(saved);
    });
    if (seriesContext) {
      this.router.navigate(['/question-bank-suite', 'prelims', 'test-series'], {
        queryParams: { seriesId: seriesContext.seriesId }
      });
    } else {
      this.router.navigate(this.testListRoute());
    }
  }

  openIntroductionEditor(): void {
    const instructions = this.paperInstructionsDraft;
    if (this.store.saving()) return;
    if (this.paperInstructionsLoading || !instructions) {
      this.paperInstructionsError = 'Question-paper instructions have not loaded.';
      return;
    }
    if (!this.store.state()) {
      this.paperInstructionsError = 'QBank data is unavailable. Reload the page before saving.';
      return;
    }

    const dialogRef = this.dialog.open(TestSeriesIntroductionDialogComponent, {
      data: {
        intro: instructions.en.html,
        introHi: instructions.hi.html,
        loadSharedInstructions: false,
        contextLabel: 'ALL TESTS',
        requireBothLanguages: true
      },
      width: '96vw',
      maxWidth: '96vw',
      height: '96vh',
      maxHeight: '96vh',
      panelClass: 'test-series-introduction-dialog',
      ariaLabelledBy: 'test-series-introduction-title'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      const currentInstructions = this.paperInstructionsDraft;
      if (!currentInstructions || !this.store.state()) {
        this.paperInstructionsError = 'QBank data is unavailable. Reload the page before saving.';
        return;
      }

      const configuration: QuestionPaperInstructionConfig = {
        en: { ...currentInstructions.en, html: result.intro },
        hi: { ...currentInstructions.hi, html: result.introHi }
      };
      this.paperInstructionsError = '';
      this.paperInstructionsDraft = structuredClone(configuration);
      this.store.update(state => {
        state.questionPaperInstructions = structuredClone(configuration);
      });
    });
  }

  toggleQuestionForTest(questionId: string, checked: boolean): void {
    if (!this.testDraft || this.isTestFrozen()) return;
    const selected = new Set(this.testDraft.questionIds);
    if (checked) selected.add(questionId);
    else selected.delete(questionId);
    this.testDraft = { ...this.testDraft, questionIds: [...selected] };
    if (checked) {
      const question = this.store.questions().find(item => item.id === questionId);
      if (question) this.showQuestionUsage(question);
    }
  }

  showQuestionUsage(question: QbankQuestion): void {
    const usages = this.allQuestionUsages(question);
    if (!usages.length) return;

    this.dialog.open(QuestionUsageInfoDialogComponent, {
      data: { usages },
      width: '560px',
      maxWidth: 'calc(100vw - 32px)',
      maxHeight: 'calc(100vh - 24px)',
      ariaLabelledBy: 'question-usage-title',
      autoFocus: false
    });
  }

  setTestStatus(test: QbankTest, status: string): void {
    this.store.update(state => {
      const current = state.tests.find(item => item.id === test.id);
      if (current) current.status = status;
    });
  }

  maxTestMarks(test: QbankTest): number {
    return test.questionIds.length * (Number.isFinite(test.marksPerQ) ? test.marksPerQ : 0);
  }

  reopenTestForStudent(test: QbankTest): void {
    const dialogRef = this.dialog.open(ReopenExamDialogComponent, {
      width: '480px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'reopen-exam-dialog-panel',
      autoFocus: false,
      data: { testTitle: this.titleFor(test) }
    });

    dialogRef.afterClosed().subscribe(details => {
      if (!details) return;
      this.reopeningTestId.set(test.id);
      this.testService.getAllTests(test.kind === 'PRELIMS' ? 'pre' : 'mains').subscribe({
        next: exams => {
          const exam = this.findLinkedExam(test, exams);
          if (!exam) {
            this.reopeningTestId.set(null);
            this.snackBar.open(
              'This QBank test is not linked to a unique student-accessible exam.',
              'Close',
              { duration: 5000 }
            );
            return;
          }
          this.testService.reopenExam(exam._id, details.email, details.until).subscribe({
            next: response => {
              this.reopeningTestId.set(null);
              this.snackBar.open(
                `Exam reopened for ${response.student?.email || details.email}`,
                'Close',
                { duration: 4000 }
              );
            },
            error: error => {
              this.reopeningTestId.set(null);
              this.snackBar.open(error.error?.message || 'Unable to reopen exam', 'Close', { duration: 4000 });
            }
          });
        },
        error: error => {
          this.reopeningTestId.set(null);
          this.snackBar.open(error.error?.message || 'Unable to find the linked exam', 'Close', { duration: 4000 });
        }
      });
    });
  }

  private findLinkedExam(test: QbankTest, exams: Array<{ _id: string; title: string; startTime: string; duration: number }>) {
    const matchingTitle = exams.filter(exam => exam.title.trim() === test.title.trim());
    if (test.start) {
      const startTime = new Date(test.start).getTime();
      const matchingSchedule = matchingTitle.filter(exam =>
        new Date(exam.startTime).getTime() === startTime &&
        exam.duration === test.duration
      );
      if (matchingSchedule.length === 1) return matchingSchedule[0];
      if (matchingSchedule.length > 1) return null;
    }
    return matchingTitle.length === 1 ? matchingTitle[0] : null;
  }

  isTestFrozen(): boolean {
    return this.testDraft?.status === 'live' || this.testDraft?.status === 'completed';
  }

  isLiveTest(): boolean {
    return this.testDraft?.status === 'live';
  }

  isCompletedTest(): boolean {
    return this.testDraft?.status === 'completed';
  }

  duplicateTest(test: QbankTest): void {
    this.store.update(state => {
      state.tests.unshift({
        ...test,
        id: this.newId(),
        title: `${test.title} (copy)`,
        status: 'draft',
        created: Date.now()
      });
    });
  }

  deleteTest(test: QbankTest): void {
    if (test.status === 'completed') return;
    if (!window.confirm(`Delete "${this.titleFor(test)}"?`)) return;
    this.store.update(state => {
      state.tests = state.tests.filter(item => item.id !== test.id);
    });
  }

  importQuestions(): void {
    this.importMessage = '';
    this.importError = '';
    const masters = this.store.masters() || this.store.emptyState().masters;
    let imported: QbankQuestion[];
    if (this.importText.trim()) {
      try {
        const parsed: unknown = JSON.parse(this.importText.trim());
        const rows = Array.isArray(parsed)
          ? parsed
          : this.isRecord(parsed) && Array.isArray(parsed['questions'])
            ? parsed['questions']
            : [];
        imported = rows.filter(this.isRecord).map(row => this.questionFromJson(row, masters))
          .filter(question => question.en.trim() || Boolean(question.hi?.trim()));
      } catch (error) {
        this.importError = error instanceof Error ? error.message : 'Could not read the JSON file.';
        return;
      }
    } else {
      const english = this.parseTextImport(this.englishImportText, masters);
      const hindi = this.parseTextImport(this.hindiImportText, masters);
      const paired = new Map<number, QbankQuestion>();
      [...english, ...hindi].forEach(item => {
        const current = paired.get(item.number) || createQuestion(this.kind(), masters);
        const importedText = item.language === 'hi' ? item.question.hi || '' : item.question.en || '';
        if (item.language === 'hi') current.hi = importedText;
        else current.en = importedText;
        this.copyImportMetadata(current, item.question);
        if (item.language === 'hi' && item.question.options?.length) current.optionsHi = item.question.options;
        else if (!current.options?.length && item.question.options?.length) current.options = item.question.options;
        if (!current.correct && item.question.correct) current.correct = item.question.correct;
        paired.set(item.number, current);
      });
      imported = [...paired.values()].filter(question => question.en.trim() || Boolean(question.hi?.trim()));
    }

    if (!imported.length) {
      this.importError = 'No valid questions found. Use JSON or start text questions with numbered markers such as Q1. or Q2.';
      return;
    }

    const seen = new Set(this.store.questions()
      .filter(question => question.kind === this.kind() && !question.deleted)
      .map(question => this.normalizedQuestion(question.en || question.hi || '')));
    const unique: QbankQuestion[] = [];
    this.duplicateImportCount = 0;
    imported.forEach(question => {
      const key = this.normalizedQuestion(question.en || question.hi || '');
      if (!key || seen.has(key)) {
        this.duplicateImportCount++;
        return;
      }
      seen.add(key);
      unique.push({ ...question, id: this.newId(), kind: this.kind(), created: Date.now() });
    });
    this.importPreview = unique;
    if (!unique.length) {
      this.importMessage = `${this.duplicateImportCount} duplicate question(s) found; there is nothing new to import.`;
    } else {
      this.importMessage = `${unique.length} question(s) ready to import. ${this.duplicateImportCount} duplicate(s) will be skipped.`;
    }
  }

  confirmImport(): void {
    if (!this.importPreview.length) return;
    const count = this.importPreview.length;
    const currentUser = this.authService.currentUser();
    const importedBy = currentUser?.fullName?.trim() || currentUser?.email?.trim() || 'Admin';
    this.store.update(state => {
      state.questions.unshift(...this.importPreview);
      state.imports.push({
        id: this.newId(),
        kind: this.kind(),
        count,
        created: Date.now(),
        importedBy,
        fileName: this.importFileName || '',
        questionIds: this.importPreview.map(question => question.id)
      });
    });
    this.importPreview = [];
    this.importText = '';
    this.englishImportText = '';
    this.hindiImportText = '';
    this.importFileName = '';
    this.importMessage = `${count} question(s) imported.`;
    this.importError = '';
  }

  cancelImportPreview(): void {
    this.importPreview = [];
    this.importMessage = '';
    this.duplicateImportCount = 0;
  }

  importHistoryForKind(): Array<Record<string, unknown>> {
    return (this.store.state()?.imports || [])
      .filter(record => record['kind'] === this.kind())
      .slice()
      .reverse();
  }

  importDate(record: Record<string, unknown>): string {
    const timestamp = typeof record['created'] === 'number' ? record['created'] : Number(record['created']);
    return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleString() : '—';
  }

  importRecordDescription(record: Record<string, unknown>): string {
    const importedBy = typeof record['importedBy'] === 'string' ? record['importedBy'].trim() : '';
    const fileName = typeof record['fileName'] === 'string' ? record['fileName'].trim() : '';
    const details = [importedBy ? `Imported by ${importedBy}` : 'Imported by Admin'];
    if (fileName) details.push(fileName);
    details.push(this.importDate(record));
    return details.join(' · ');
  }

  undoImport(record: Record<string, unknown>): void {
    const ids = Array.isArray(record['questionIds'])
      ? record['questionIds'].filter((id): id is string => typeof id === 'string')
      : [];
    if (!ids.length || record['undone'] === true) return;
    if (!window.confirm(`Undo this import of ${ids.length} question(s)? Questions used by tests will be kept.`)) return;

    let removed = 0;
    let kept = 0;
    this.store.update(state => {
      const used = new Set(state.tests.flatMap(test => test.questionIds));
      state.questions.forEach(question => {
        if (!ids.includes(question.id)) return;
        if (used.has(question.id)) kept++;
        else {
          question.deleted = true;
          removed++;
        }
      });
      record['undone'] = true;
    });
    this.importMessage = `${removed} question(s) removed from the bank; ${kept} kept because tests use them.`;
  }

  async readImportFile(event: Event, language: 'json' | 'en' | 'hi'): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024 || !/\.(json|txt|md|docx)$/i.test(file.name)) {
      this.importError = 'Select a JSON, TXT, MD or DOCX file up to 20 MB.';
      return;
    }
    try {
      this.importFileName = file.name;
      if (/\.json$/i.test(file.name)) {
        this.englishImportText = '';
        this.hindiImportText = '';
        this.importText = await file.text();
      } else {
        this.importText = '';
        const text = /\.docx$/i.test(file.name) ? await this.extractDocxText(file) : await file.text();
        if (language === 'hi') this.hindiImportText = text;
        else this.englishImportText = text;
      }
      this.importPreview = [];
      this.importError = '';
      this.importMessage = `${file.name} is ready to preview.`;
    } catch (error) {
      this.importError = error instanceof Error ? error.message : 'Could not read this import file.';
    } finally {
      (event.target as HTMLInputElement).value = '';
    }
  }

  masterValues(): Array<string | QbankNamedMaster> {
    const masters = this.store.masters();
    if (!masters) return [];
    return masters[this.masterTab()];
  }

  masterName(value: string | QbankNamedMaster): string {
    return typeof value === 'string' ? value : value.name;
  }

  masterDetail(value: string | QbankNamedMaster): string {
    return typeof value === 'string' ? '' : value.type || 'Optional subject';
  }

  addMaster(): void {
    const name = this.newMasterName.trim();
    if (!name) return;
    if (this.masterValues().some(item => this.masterName(item).toLowerCase() === name.toLowerCase())) return;
    this.store.update(state => {
      const tab = this.masterTab();
      if (tab === 'papers') state.masters.papers.push({ name, type: this.newMasterType });
      else if (tab === 'optionals') state.masters.optionals.push({ name, subjects: [] });
      else if (tab === 'exams') state.masters.exams.push(name);
      else if (tab === 'subjects') state.masters.subjects.push(name);
      else state.masters.directives.push(name);
    });
    this.newMasterName = '';
  }

  selectMasterTab(tab: string): void {
    if (!this.isMasterTab(tab)) return;
    this.router.navigate(['/question-bank-suite', 'master', tab]);
  }

  removeMaster(value: string | QbankNamedMaster): void {
    const name = this.masterName(value);
    if (!window.confirm(`Remove "${name}" from master data?`)) return;
    this.store.update(state => {
      const tab = this.masterTab();
      if (tab === 'exams') state.masters.exams = state.masters.exams.filter(item => item !== name);
      else if (tab === 'subjects') state.masters.subjects = state.masters.subjects.filter(item => item !== name);
      else if (tab === 'papers') state.masters.papers = state.masters.papers.filter(item => item.name !== name);
      else if (tab === 'optionals') state.masters.optionals = state.masters.optionals.filter(item => item.name !== name);
      else state.masters.directives = state.masters.directives.filter(item => item !== name);
    });
  }

  tagsForKind(): Array<{ name: string; count: number; category?: string; subCategory?: string; topic?: string }> {
    const counts = new Map<string, number>();
    this.store.questions().filter(question => question.kind === this.kind()).forEach(question => {
      (question.tags || []).forEach(tag => counts.set(tag, (counts.get(tag) || 0) + 1));
    });
    const definitions = (this.store.masters()?.tags || []).filter(tag => tag.kind === this.kind());
    definitions.forEach(tag => {
      if (!counts.has(tag.path)) counts.set(tag.path, 0);
    });
    return [...counts].map(([name, count]) => {
      const definition = definitions.find(tag => tag.path === name);
      const parts = name.split('/').map(part => part.trim());
      return {
        name,
        count,
        category: definition?.category || parts[0],
        subCategory: definition?.subCategory || parts[1],
        topic: definition?.topic || parts.slice(2).join('/')
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }

  questionTagOptions(): Array<{ name: string; count: number; category?: string; subCategory?: string; topic?: string }> {
    const query = this.questionTagSearch.trim().toLowerCase();
    return this.tagsForKind().filter(tag =>
      !query || `${tag.name} ${tag.category || ''} ${tag.subCategory || ''} ${tag.topic || ''}`
        .toLowerCase().includes(query)
    );
  }

  tagCategories(): string[] {
    return [...new Set((this.store.masters()?.tags || [])
      .filter(tag => tag.kind === this.kind())
      .map(tag => tag.category))]
      .sort((a, b) => a.localeCompare(b));
  }

  tagSubcategories(): string[] {
    const category = this.normalizeTagPart(this.tagDraft.category);
    return [...new Set((this.store.masters()?.tags || [])
      .filter(tag => tag.kind === this.kind() && tag.category === category)
      .map(tag => tag.subCategory))]
      .sort((a, b) => a.localeCompare(b));
  }

  setTagKind(kind: QbankKind): void {
    this.kind.set(kind);
    this.tagDraft = { category: '', subCategory: '', topic: '' };
    this.editingTagPath = null;
    this.tagFormVisible = false;
    this.tagError = '';
    this.tagNotice = '';
  }

  openTagForm(): void {
    if (this.tagFormVisible) {
      this.cancelTagForm();
      return;
    }
    this.editingTagPath = null;
    this.tagDraft = { category: '', subCategory: '', topic: '' };
    this.tagError = '';
    this.tagNotice = '';
    this.tagFormVisible = true;
  }

  editTag(tag: { name: string; category?: string; subCategory?: string; topic?: string }): void {
    const definition = (this.store.masters()?.tags || []).find(item =>
      item.kind === this.kind() && item.path === tag.name
    );
    this.editingTagPath = tag.name;
    this.tagDraft = {
      category: definition?.category || tag.category || '',
      subCategory: definition?.subCategory || tag.subCategory || '',
      topic: definition?.topic || tag.topic || ''
    };
    this.tagError = '';
    this.tagNotice = '';
    this.tagFormVisible = true;
  }

  cancelTagForm(): void {
    this.tagFormVisible = false;
    this.editingTagPath = null;
    this.tagDraft = { category: '', subCategory: '', topic: '' };
    this.tagError = '';
    this.tagNotice = '';
  }

  saveQuestionBankTag(): void {
    this.tagError = '';
    this.tagNotice = '';
    if (!this.store.state()) {
      this.tagError = 'Question Bank data is not loaded yet. Please retry after it finishes loading.';
      return;
    }

    const category = this.normalizeTagPart(this.tagDraft.category);
    const subCategory = this.normalizeTagPart(this.tagDraft.subCategory);
    const topic = this.normalizeTagPart(this.tagDraft.topic);
    if (!category || !subCategory || !topic) {
      this.tagError = 'Category, subcategory and topic are required.';
      return;
    }
    if ([category, subCategory, topic].some(part => part.includes('/'))) {
      this.tagError = 'Do not use "/" inside a category, subcategory or topic name.';
      return;
    }

    const path = `${category}/${subCategory}/${topic}`;
    const tags = this.store.masters()?.tags || [];
    if (tags.some(tag =>
      tag.kind === this.kind() &&
      tag.path.toLowerCase() === path.toLowerCase() &&
      tag.path !== this.editingTagPath
    )) {
      this.tagError = 'This category, subcategory and topic already exist.';
      return;
    }

    const tag: QbankTag = { kind: this.kind(), category, subCategory, topic, path };
    this.store.update(state => {
      if (this.editingTagPath) {
        const oldPath = this.editingTagPath;
        state.questions.forEach(question => {
          if (question.kind !== this.kind()) return;
          question.tags = [...new Set((question.tags || []).map(value => value === oldPath ? path : value))];
        });
        state.masters.tags = (state.masters.tags || [])
          .filter(item => item.kind !== this.kind() || (item.path !== oldPath && item.path !== path))
          .concat(tag);
      } else {
        state.masters.tags = [...(state.masters.tags || []), tag];
      }
    });
    if (this.editingTagPath) {
      this.editingTagPath = path;
      this.tagNotice = `Updated #${path}.`;
    } else {
      this.tagDraft = { category, subCategory, topic: '' };
      this.tagNotice = `Created #${path}. You can now assign it to questions.`;
    }
  }

  deleteTag(name: string): void {
    if (!window.confirm(`Remove "${name}" from all questions?`)) return;
    if (this.editingTagPath === name) this.cancelTagForm();
    this.tagError = '';
    this.tagNotice = '';
    this.store.update(state => {
      state.questions.forEach(question => {
        if (question.kind === this.kind()) question.tags = (question.tags || []).filter(tag => tag !== name);
      });
      state.masters.tags = (state.masters.tags || []).filter(tag =>
        tag.kind !== this.kind() || tag.path !== name
      );
    });
  }

  @HostListener('document:click', ['$event'])
  closeQuestionTagDropdown(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element) || !target.closest('.question-tag-picker')) {
      this.questionTagDropdownOpen = false;
    }
  }

  toggleQuestionTag(tag: string, checked: boolean): void {
    const selected = new Set(this.selectedQuestionTags);
    if (checked) selected.add(tag);
    else selected.delete(tag);
    this.selectedQuestionTags = [...selected];
  }

  private normalizeTagPart(value: string): string {
    return value.trim().replace(/\s+/g, ' ').toLowerCase();
  }

  downloadBackup(): void {
    const state = this.store.state();
    if (!state) return;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thinkcivil-qbank-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    this.backupMessage = 'Backup downloaded.';
    this.backupError = '';
  }

  async restoreBackup(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.backupMessage = '';
    this.backupError = '';
    try {
      const result = this.store.replaceState(JSON.parse(await file.text()) as unknown);
      if (result) this.backupError = result;
      else this.backupMessage = 'Backup restored; saving changes to the server.';
    } catch {
      this.backupError = 'Could not read this backup file.';
    } finally {
      input.value = '';
    }
  }

  clearAllData(): void {
    if (!window.confirm('Delete all QBank questions, tests, imports and master data? This cannot be undone.')) return;
    this.store.update(state => {
      const empty = this.store.emptyState();
      state.version = empty.version;
      state.questions = empty.questions;
      state.tests = empty.tests;
      state.masters = empty.masters;
      state.imports = empty.imports;
    });
    this.backupMessage = 'QBank data cleared.';
    this.backupError = '';
  }

  private questionFromJson(row: Record<string, unknown>, masters: QbankMasters): QbankQuestion {
    const questionText = this.isRecord(row['question']) ? row['question'] : {};
    const rawOptions = Array.isArray(row['options']) ? row['options'] : [];
    const tags = Array.isArray(row['tags'])
      ? row['tags'].filter((tag): tag is string => typeof tag === 'string')
      : typeof row['tags'] === 'string' ? row['tags'].split(',').map(tag => tag.trim()).filter(Boolean) : [];
    const base = createQuestion(this.kind(), masters);
    return {
      ...base,
      id: '',
      en: typeof row['en'] === 'string' ? row['en']
        : typeof questionText['english'] === 'string' ? questionText['english'] : '',
      hi: typeof row['hi'] === 'string' ? row['hi']
        : typeof questionText['hindi'] === 'string' ? questionText['hindi'] : '',
      options: this.kind() === 'PRELIMS'
        ? rawOptions.filter((option): option is string => typeof option === 'string')
        : [],
      optionsHi: this.kind() === 'PRELIMS' && Array.isArray(row['optionsHi'])
        ? row['optionsHi'].filter((option): option is string => typeof option === 'string')
        : [],
      correct: this.kind() === 'PRELIMS' && (typeof row['correct'] === 'string' || typeof row['correct'] === 'number')
        ? String(row['correct'])
        : '',
      subject: typeof row['subject'] === 'string' ? row['subject'] : base.subject,
      exam: typeof row['exam'] === 'string' ? row['exam'] : base.exam,
      source: typeof row['source'] === 'string' ? row['source'] : base.source,
      difficulty: typeof row['difficulty'] === 'string' ? row['difficulty'] : base.difficulty,
      paper: typeof row['paper'] === 'string' ? row['paper'] : base.paper,
      topic: typeof row['topic'] === 'string' ? row['topic'] : '',
      marks: typeof row['marks'] === 'number' ? row['marks'] : base.marks,
      optSubject: typeof row['optSubject'] === 'string' ? row['optSubject'] : '',
      optPaper: typeof row['optPaper'] === 'string' ? row['optPaper'] : 'Paper-I',
      year: typeof row['year'] === 'string' || typeof row['year'] === 'number' ? row['year'] : undefined,
      tags
    };
  }

  private parseTextImport(text: string, masters: QbankMasters): ParsedImportQuestion[] {
    const blocks: Array<{ number: number; lines: string[] }> = [];
    let current: { number: number; lines: string[] } | null = null;
    for (const rawLine of text.replace(/\r/g, '').split('\n')) {
      const line = rawLine.replace(/[\u200b\u00a0]/g, ' ').trim()
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/__(.*?)__/g, '$1');
      if (!line) continue;
      const marker = line.match(/^(?:Q(?:uestion)?\s*\.?\s*|प्रश्न\s*\.?\s*|प्र\s*\.\s*)(\d+)\s*[.):\-–]?\s*(.*)$/i);
      if (marker) {
        current = { number: Number(marker[1]), lines: [] };
        if (marker[2]) current.lines.push(marker[2]);
        blocks.push(current);
      } else if (current && !/^[-=_*#~]{3,}$/.test(line)) {
        current.lines.push(line);
      }
    }

    return blocks.map(block => {
      const questionLines: string[] = [];
      const options: string[] = [];
      const metadata: Record<string, string> = {};
      let activeOption = -1;
      let activeMetadata = '';
      const metadataNames: Record<string, string> = {
        exam: 'exam', year: 'year', 'pyq year': 'year', subject: 'subject',
        source: 'source', difficulty: 'difficulty', level: 'difficulty',
        paper: 'paper', topic: 'topic', chapter: 'topic', tags: 'tags', tag: 'tags',
        answer: 'answer', ans: 'answer', correct: 'answer', 'correct answer': 'answer',
        marks: 'marks', words: 'words', 'word limit': 'words',
        'optional subject': 'optSubject', optional: 'optSubject', 'opt subject': 'optSubject',
        'optional paper': 'optPaper', 'opt paper': 'optPaper',
        explanation: 'explanation', solution: 'explanation', approach: 'explanation',
        directive: 'directive', keywords: 'keywords',
        'परीक्षा': 'exam', 'वर्ष': 'year', 'विषय': 'subject', 'स्रोत': 'source',
        'उत्तर': 'answer', 'सही उत्तर': 'answer', 'अंक': 'marks', 'शब्द': 'words',
        'शब्द सीमा': 'words', 'व्याख्या': 'explanation', 'स्पष्टीकरण': 'explanation'
      };

      for (const line of block.lines) {
        const label = line.match(/^([A-Za-z\u0900-\u097f][A-Za-z\u0900-\u097f /]{0,28})\s*[:：]\s*(.*)$/);
        const key = label ? metadataNames[label[1].trim().toLowerCase()] : undefined;
        if (key) {
          metadata[key] = metadata[key]
            ? `${metadata[key]}${key === 'explanation' ? '\n' : ' '}${label?.[2].trim() || ''}`
            : label?.[2].trim() || '';
          activeMetadata = key;
          activeOption = -1;
          continue;
        }

        const inlineOptions = this.kind() === 'PRELIMS'
          ? [...line.matchAll(/\(([a-d])\)\s*/gi)]
          : [];
        if (inlineOptions.length >= 2 && inlineOptions[0].index !== undefined) {
          const firstIndex = inlineOptions[0].index;
          if (firstIndex > 0) questionLines.push(line.slice(0, firstIndex).trim());
          inlineOptions.forEach((match, index) => {
            const start = (match.index || 0) + match[0].length;
            const end = index + 1 < inlineOptions.length ? inlineOptions[index + 1].index : line.length;
            options.push(line.slice(start, end).trim());
          });
          activeOption = options.length - 1;
          activeMetadata = '';
          continue;
        }

        const option = line.match(/^\(?([a-d])[\).]\s*(.*)$/i);
        if (this.kind() === 'PRELIMS' && option) {
          options.push(option[2].trim());
          activeOption = options.length - 1;
          activeMetadata = '';
          continue;
        }
        if (activeMetadata) {
          metadata[activeMetadata] += `${activeMetadata === 'explanation' ? '\n' : ' '}${line}`;
        } else if (activeOption >= 0 && options[activeOption] !== undefined) {
          options[activeOption] += ` ${line}`;
        } else {
          questionLines.push(line);
        }
      }

      const textValue = questionLines.join('\n').trim();
      const hindiLetters = (textValue.match(/[\u0900-\u097f]/g) || []).length;
      const latinLetters = (textValue.match(/[A-Za-z]/g) || []).length;
      const language: 'en' | 'hi' = hindiLetters > latinLetters * 0.5 ? 'hi' : 'en';
      const base = createQuestion(this.kind(), masters);
      const answer = metadata['answer']?.match(/(?:^|[^A-Z])([A-D])(?:$|[^A-Z])/i)?.[1]?.toUpperCase()
        || metadata['answer']?.match(/[1-4]/)?.[0];
      const question: QbankQuestion = {
        ...base,
        en: language === 'en' ? textValue : '',
        hi: language === 'hi' ? textValue : '',
        options,
        optionsHi: language === 'hi' ? options : [],
        correct: answer && /^[1-4]$/.test(answer) ? 'ABCD'[Number(answer) - 1] : answer || '',
        exam: metadata['exam'] || base.exam,
        year: metadata['year'],
        subject: metadata['subject'] || base.subject,
        source: metadata['source'] || base.source,
        difficulty: metadata['difficulty'] || base.difficulty,
        paper: this.paperScope() || metadata['paper'] || base.paper,
        topic: metadata['topic'] || '',
        marks: Number(metadata['marks']) || base.marks,
        optSubject: metadata['optSubject'] || '',
        optPaper: metadata['optPaper'] || 'Paper-I',
        tags: (metadata['tags'] || '').split(',').map(tag => tag.trim()).filter(Boolean),
        explanation: metadata['explanation'] || '',
        directive: metadata['directive'] || '',
        keywords: metadata['keywords'] || '',
        words: Number(metadata['words']) || undefined
      };
      return { number: block.number, language, question };
    }).filter(item => item.question.en || item.question.hi);
  }

  private copyImportMetadata(target: QbankQuestion, source: QbankQuestion): void {
    const defaults = createQuestion(target.kind, this.store.masters() || this.store.emptyState().masters);
    if (source.exam && source.exam !== defaults.exam) target.exam = source.exam;
    if (source.subject && source.subject !== defaults.subject) target.subject = source.subject;
    if (source.source && source.source !== defaults.source) target.source = source.source;
    if (source.difficulty && source.difficulty !== defaults.difficulty) target.difficulty = source.difficulty;
    if (source.paper && source.paper !== defaults.paper) target.paper = source.paper;
    if (source.topic) target.topic = source.topic;
    if (source.marks !== undefined && source.marks !== defaults.marks) target.marks = source.marks;
    if (source.optSubject) target.optSubject = source.optSubject;
    if (source.optPaper && source.optPaper !== defaults.optPaper) target.optPaper = source.optPaper;
    if (source.year !== undefined) target.year = source.year;
    if (source.tags?.length) target.tags = source.tags;
  }

  private normalizedQuestion(text: string): string {
    return this.plainQuestionText(text).toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  }

  private toEditorHtml(text: string): string {
    if (!text) return '';
    if (/<(?:p|br|h[1-6]|strong|b|em|i|u|s|ul|ol|li|table|blockquote|a|div|span)\b/i.test(text)) {
      return text;
    }
    return `<p>${text.split(/\r?\n/).map(line => this.escapeHtml(line)).join('<br>')}</p>`;
  }

  private plainQuestionText(text: string): string {
    return text
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|li|h[1-6]|blockquote|tr)>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, '\'');
  }

  private escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private async extractDocxText(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    let endRecord = -1;
    for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65_557); offset--) {
      if (view.getUint32(offset, true) === 0x06054b50) {
        endRecord = offset;
        break;
      }
    }
    if (endRecord < 0) throw new Error('This DOCX file is not a valid Word document.');

    const entryCount = view.getUint16(endRecord + 10, true);
    let cursor = view.getUint32(endRecord + 16, true);
    const decoder = new TextDecoder();
    for (let index = 0; index < entryCount; index++) {
      if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error('Could not read the DOCX file structure.');
      const method = view.getUint16(cursor + 10, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const uncompressedSize = view.getUint32(cursor + 24, true);
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
      cursor += 46 + nameLength + extraLength + commentLength;
      if (name !== 'word/document.xml') continue;
      if (uncompressedSize > 20 * 1024 * 1024) throw new Error('The DOCX document content exceeds 20 MB.');

      if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('Could not read the DOCX document content.');
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.subarray(dataStart, dataStart + compressedSize);
      let xml: string;
      if (method === 0) xml = decoder.decode(compressed);
      else if (method === 8) {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        xml = await new Response(stream).text();
      } else {
        throw new Error('This DOCX compression format is not supported.');
      }

      const documentXml = new DOMParser().parseFromString(xml, 'application/xml');
      if (documentXml.querySelector('parsererror')) throw new Error('Could not parse Word document content.');
      let nextQuestion = 1;
      return Array.from(documentXml.getElementsByTagNameNS('*', 'p'))
        .map(paragraph => {
          const text = paragraph.textContent?.trim() || '';
          const numberedQuestion = text.match(/^(\d+)\.\s+(.+)$/);
          const properties = paragraph.getElementsByTagNameNS('*', 'pPr')[0];
          const isListItem = Boolean(properties?.getElementsByTagNameNS('*', 'numPr').length);
          if (!isListItem && numberedQuestion && Number(numberedQuestion[1]) === nextQuestion) {
            nextQuestion++;
            return `Q${numberedQuestion[1]}. ${numberedQuestion[2]}`;
          }
          return text;
        })
        .filter(Boolean)
        .join('\n');
    }
    throw new Error('The DOCX file does not contain Word question content.');
  }

  kindLabel(kind: QbankKind): string {
    const feature = this.featureKey();
    if (feature === 'essay') return 'Essay';
    if (feature === 'qualifying') return 'Qualifying';
    if (feature === 'optional') return 'Optional';
    return kind === 'PRELIMS' ? 'Prelims' : 'Mains';
  }

  testsPageTitle(): string {
    const feature = this.featureKey();
    if (feature === 'essay') return 'Essay Tests';
    if (feature === 'qualifying') return 'Qualifying Tests';
    if (feature === 'optional') return 'Optional Tests';
    if (feature === 'prelims') return 'Prelims Tests';
    return 'Mains Mentorship';
  }

  showPaperFilter(): boolean {
    const feature = this.featureKey();
    return feature === 'mains' || feature === 'qualifying';
  }

  showOptionalFilter(): boolean {
    const feature = this.featureKey();
    return feature === 'mains' || feature === 'optional';
  }

  kindQuestions(): QbankQuestion[] {
    return this.store.questions().filter(question => question.kind === this.kind() && !question.deleted);
  }

  questionBankLink(): string[] {
    return this.isEssaySection()
      ? ['/question-bank-suite', 'mains', 'essay']
      : ['/question-bank-suite', this.kind().toLowerCase(), 'questions'];
  }

  testPickerQuestions(): QbankQuestion[] {
    const selected = new Set(this.testDraft?.questionIds || []);
    const seriesContext = this.testSeriesContext();
    const query = this.testPickerSearch.trim().toLowerCase();
    return this.store.questions().filter(question =>
      question.kind === this.kind() &&
      this.matchesPickerScope(question) &&
      (selected.has(question.id) ||
        (!question.deleted && (!seriesContext || question.exam === this.testDraft?.exam))) &&
      (!this.testPickerExamFilter || question.exam === this.testPickerExamFilter) &&
      (!this.testPickerSubjectFilter || question.subject === this.testPickerSubjectFilter) &&
      (!this.testPickerPaperFilter || question.paper === this.testPickerPaperFilter) &&
      (!this.testPickerTagFilter || question.tags?.includes(this.testPickerTagFilter)) &&
      (!query || [
        question.en,
        question.hi || '',
        question.exam || '',
        question.subject || '',
        question.paper || '',
        question.topic || '',
        ...(question.tags || [])
      ].join(' ').replace(/<[^>]*>/g, ' ').toLowerCase().includes(query))
    ).sort((left, right) =>
      Number(selected.has(right.id)) - Number(selected.has(left.id))
    );
  }

  testPickerFilterValues(field: 'exam' | 'subject' | 'paper' | 'tag'): string[] {
    const values = new Set<string>();
    for (const question of this.store.questions()) {
      if (question.kind !== this.kind() || !this.matchesPickerScope(question)) continue;
      if (field === 'tag') {
        for (const tag of question.tags || []) {
          if (tag.trim()) values.add(tag.trim());
        }
      } else {
        const value = question[field];
        if (typeof value === 'string' && value.trim()) values.add(value.trim());
      }
    }
    return [...values].sort((left, right) => left.localeCompare(right));
  }

  clearTestPickerFilters(): void {
    this.testPickerSearch = '';
    this.testPickerExamFilter = '';
    this.testPickerSubjectFilter = '';
    this.testPickerPaperFilter = '';
    this.testPickerTagFilter = '';
  }

  questionTitle(id: string): string {
    return this.store.questions().find(question => question.id === id)?.en || 'Question no longer available';
  }

  backToTests(): void {
    const seriesContext = this.testSeriesContext();
    if (seriesContext) {
      this.router.navigate(['/question-bank-suite', 'prelims', 'test-series'], {
        queryParams: { seriesId: seriesContext.seriesId }
      });
      return;
    }
    this.router.navigate(this.testListRoute());
  }

  isEssaySection(): boolean {
    return this.featureKey() === 'essay' || isEssayPaper(this.paperScope());
  }

  gsSubjects(): string[] {
    return withoutEssayNames(this.store.masters()?.subjects || []);
  }

  gsPapers(): Array<{ name: string; type?: string }> {
    return (this.store.masters()?.papers || []).filter(paper =>
      !isEssayPaper(paper.name) && paper.type !== 'ESSAY' && !isQualifyingName(paper.name)
    );
  }

  qualifyingPapers(): Array<{ name: string; type?: string }> {
    return (this.store.masters()?.papers || []).filter(paper => isQualifyingName(paper.name));
  }

  papersForFeature(): Array<{ name: string; type?: string }> {
    const feature = this.featureKey();
    if (feature === 'qualifying') return this.qualifyingPapers();
    if (feature === 'essay') return [];
    return this.gsPapers();
  }

  isQualifyingSection(): boolean {
    return this.featureKey() === 'qualifying';
  }

  isOptionalSection(): boolean {
    return this.featureKey() === 'optional';
  }

  private applyPaperScope(): void {
    const fromQuery = this.route.snapshot.queryParamMap.get('paper')?.trim() || '';
    const fromData = typeof this.route.snapshot.data['paper'] === 'string'
      ? this.route.snapshot.data['paper']
      : '';
    const paper = fromQuery || fromData;
    this.paperScope.set(paper);
    if (paper) this.testPaperFilter = paper;
    this.essayType.set(this.route.snapshot.queryParamMap.get('essayType')?.trim() || '');
  }

  private applyFeatureKey(data: Record<string, unknown>): void {
    const fromData = data['feature'];
    if (fromData === 'essay' || fromData === 'qualifying' || fromData === 'optional' || fromData === 'mains' || fromData === 'prelims') {
      this.featureKey.set(fromData);
      return;
    }
    const fromUrl = featureFromUrl(this.router.url || '');
    if (fromUrl) {
      this.featureKey.set(fromUrl);
      return;
    }
    if (isEssayPaper(this.paperScope())) this.featureKey.set('essay');
    else if (this.kind() === 'PRELIMS') this.featureKey.set('prelims');
    else this.featureKey.set('mains');
  }

  private suiteBase(): string[] {
    const feature = this.featureKey();
    if (feature === 'essay') return ['/question-bank-suite', 'mains', 'essay'];
    if (feature === 'qualifying') return ['/question-bank-suite', 'mains', 'qualifying'];
    if (feature === 'optional') return ['/question-bank-suite', 'mains', 'optional'];
    return ['/question-bank-suite', this.kind().toLowerCase()];
  }

  private testListRoute(): string[] {
    if (this.featureKey() === 'mains') {
      return ['/question-bank-suite', 'mains-mentorship'];
    }
    return [...this.suiteBase(), 'tests'];
  }

  private testEditorRoute(id: string): string[] {
    if (this.featureKey() === 'mains') {
      return ['/question-bank-suite', 'mains-mentorship', id];
    }
    return [...this.suiteBase(), 'tests', id];
  }

  private defaultPaperForFeature(kind: QbankKind): string {
    const feature = this.featureKey();
    if (feature === 'essay') return 'Essay';
    if (feature === 'qualifying') return this.qualifyingPapers()[0]?.name || 'Qualifying';
    if (feature === 'optional') return '';
    return kind === 'MAINS' ? (this.gsPapers()[0]?.name || '') : '';
  }

  private defaultSubjectForFeature(): string {
    const feature = this.featureKey();
    if (feature === 'essay') return 'Essay';
    return this.gsSubjects()[0] || '';
  }

  private scopedPaper(paper?: string): string {
    const feature = this.featureKey();
    if (feature === 'essay') return 'Essay';
    return this.paperScope() || paper || '';
  }

  private scopedSubject(subject?: string): string {
    const feature = this.featureKey();
    if (feature === 'essay') return 'Essay';
    return subject || '';
  }

  private isEssayContent(paper?: string, subject?: string): boolean {
    if (isEssayPaper(paper) || isEssayName(subject)) return true;
    return (this.store.masters()?.papers || []).some(item =>
      item.type === 'ESSAY' && item.name === paper
    );
  }

  private matchesPickerScope(question: QbankQuestion): boolean {
    return this.matchesQuestionScope(question);
  }

  private matchesQuestionScope(question: QbankQuestion): boolean {
    return this.matchesFeatureScope(question.paper, question.subject, question.optSubject, question['feature'] as string);
  }

  private matchesTestScope(test: QbankTest): boolean {
    return this.matchesFeatureScope(test.paper, test.subject, test.optionalSubject, test['feature'] as string);
  }

  private matchesFeatureScope(paper?: string, subject?: string, optionalSubject?: string, featureTag?: string): boolean {
    const feature = this.featureKey();
    if (featureTag === 'prelims' || featureTag === 'mains' || featureTag === 'essay' || featureTag === 'qualifying' || featureTag === 'optional') {
      return featureTag === feature;
    }
    const isEssay = this.isEssayContent(paper, subject);
    const isQualifying = isQualifyingName(paper) || isQualifyingName(subject);
    const hasOptional = !!(optionalSubject || '').trim();
    if (feature === 'essay') return isEssay;
    if (feature === 'qualifying') return isQualifying && !hasOptional;
    if (feature === 'optional') return hasOptional;
    if (feature === 'mains') return !isEssay && !isQualifying && !hasOptional;
    return true;
  }

  private withScopedPaper<T extends { paper?: string; subject?: string }>(item: T): T {
    if (!this.isEssaySection()) return item;
    return {
      ...item,
      paper: 'Essay',
      subject: 'Essay'
    };
  }

  private addMinutesToLocalDateTime(value: string, minutes: number): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    date.setMinutes(date.getMinutes() + minutes);
    const pad = (part: number) => String(part).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  private isMasterTab(value: string | null): value is MasterTab {
    return value === 'exams' || value === 'subjects' || value === 'papers' ||
      value === 'optionals' || value === 'directives';
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private newId(): string {
    return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}
