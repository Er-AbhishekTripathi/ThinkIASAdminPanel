import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { TestService } from '../../../shared/services/test.service';
import { QuestionService } from '../../../shared/services/question.service';
import { MainsQuestionService } from '../../../shared/services/mains-question.service';
import { TagService } from '../../../shared/services/tag.service';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environment/environment';
import { QuestionBankSuiteStateService } from '../../admin/question-bank-suite/question-bank-suite-state.service';
import { LanguageService } from '../../../shared/i18n/language.service';

interface Question {
  _id: string;
  uid: string;
  exam?: string;
  subject?: string;
  paper?: string;
  question: {
    english: string;
    hindi: string;
    _id?: string;
  };
  options: Array<{
    english: string;
    hindi: string;
    _id?: string;
  }>;
  correctAnswer: number;
  description?: {
    english: string;
    hindi: string;
  };
  tags: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface Tag {
  _id: string;
  tag: string;
  types?: string;
  questionCount: number;
}

@Component({
  selector: 'app-create-test-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    CKEditorModule
  ],
  templateUrl: './create-test-dialog.component.html',
  styleUrl: './create-test-dialog.component.css'
})
export class CreateTestDialogComponent implements OnInit {
  readonly language = inject(LanguageService);
  private fb = inject(FormBuilder);
  private testService = inject(TestService);
  private questionService = inject(QuestionService);
  private mainsQuestionService = inject(MainsQuestionService);
  private tagService = inject(TagService);
  private snackBar = inject(MatSnackBar);
  private dialogRef = inject(MatDialogRef<CreateTestDialogComponent>);
  private data = inject(MAT_DIALOG_DATA);
  private http = inject(HttpClient);
  private qbankStore = inject(QuestionBankSuiteStateService);

  testForm: FormGroup;
  isEdit = signal(false);
  loading = signal(false);
  questionsLoading = signal(false);
  
  // Questions from API
  allQuestions = signal<Question[]>([]);
  filteredQuestions = signal<Question[]>([]);
  
  // Tags
  tags = signal<Tag[]>([]);
  tagsLoading = signal(false);
  currentFilterTag = signal<string | null>(null);
  showTagFilter = signal(false);
  
  // Add by UID functionality
  showAddByUid = signal(false);
  uidTextareaValue = signal('');
  uidProcessingStatus = signal<'idle' | 'loading' | 'success' | 'error'>('idle');
  showAddByType = signal(false);
  selectedQuestionType = signal('');
  
  // Question selection
  selectedQuestions = signal<Question[]>([]);
  temporarilySelectedUids = signal<string[]>([]);
  usageByQuestion = signal<Map<string, string[]>>(new Map());
  questionMetaByUid = signal<Map<string, { exam?: string; subject?: string; paper?: string }>>(new Map());
  readonly hours = Array.from({ length: 24 }, (_, hour) => this.padZero(hour));
  readonly minutes = Array.from({ length: 60 }, (_, minute) => this.padZero(minute));
  public Editor = ClassicEditor;
  public editorConfig = {
    toolbar: [
      'heading', '|',
      'bold', 'italic', '|',
      'bulletedList', 'numberedList', '|',
      'insertTable', 'blockQuote', '|',
      'undo', 'redo'
    ],
    table: {
      contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells']
    }
  };

  get isMainsSeries(): boolean {
    return this.data?.seriesKind === 'mains';
  }

  constructor() {
    this.isEdit.set(!!this.data?.test);
    this.testForm = this.createTestForm();
  }

  setDefaultDateTime() {
  const now = new Date();
  now.setSeconds(0, 0);
  const startTime = now;
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000); // 1 hour duration

  this.setScheduleValues(startTime, endTime);
}

  private setScheduleValues(startTime: Date, endTime: Date) {
    this.testForm.patchValue({
      startTime: this.formatDateTimeForInput(startTime),
      startDate: this.dateOnly(startTime),
      startHour: this.padZero(startTime.getHours()),
      startMinute: this.padZero(startTime.getMinutes()),
      endTime: this.formatDateTimeForInput(endTime),
      endDate: this.dateOnly(endTime),
      endHour: this.padZero(endTime.getHours()),
      endMinute: this.padZero(endTime.getMinutes())
    });
  }

  private dateOnly(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  getToday(): Date {
    return this.dateOnly(new Date());
  }

  getMinStartDate(): Date | null {
    return this.isEdit() || this.data?.startTime ? null : this.getToday();
  }

  getMinEndDate(): Date | null {
    const startDate = this.testForm?.get('startDate')?.value;
    return startDate instanceof Date ? this.dateOnly(startDate) : null;
  }

  private updateCombinedDateTime(kind: 'start' | 'end') {
    const prefix = kind === 'start' ? 'start' : 'end';
    const date = this.testForm.get(`${prefix}Date`)?.value;
    const hour = this.testForm.get(`${prefix}Hour`)?.value;
    const minute = this.testForm.get(`${prefix}Minute`)?.value;

    if (!(date instanceof Date) || hour === null || minute === null || hour === '' || minute === '') {
      this.testForm.get(`${prefix}Time`)?.setValue('', { emitEvent: false });
      return;
    }

    const selectedDateTime = new Date(date);
    selectedDateTime.setHours(Number(hour), Number(minute), 0, 0);
    this.testForm.get(`${prefix}Time`)?.setValue(this.formatDateTimeForInput(selectedDateTime), { emitEvent: false });
  }

  onStartScheduleChange() {
    this.updateCombinedDateTime('start');
    this.onDateTimeChange();
  }

  onEndScheduleChange() {
    this.updateCombinedDateTime('end');
    this.testForm.get('endTime')?.updateValueAndValidity();
  }

  private formatDateTimeForInput(date: Date): string {
    const year = date.getFullYear();
    const month = this.padZero(date.getMonth() + 1);
    const day = this.padZero(date.getDate());
    const hours = this.padZero(date.getHours());
    const minutes = this.padZero(date.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  private padZero(num: number): string {
    return num.toString().padStart(2, '0');
  }

  futureDateValidator(control: FormControl): { [key: string]: any } | null {
    if (!control.value || this.isEdit() || this.data?.startTime) return null;
    const selectedTime = new Date(control.value);
    const now = new Date();
    now.setSeconds(0, 0);
    if (selectedTime < now) {
      return { 'pastDate': 'Start time cannot be in the past' };
    }
    return null;
  }

  onDateTimeChange() {
  const startTimeControl = this.testForm.get('startTime');
  const endTimeControl = this.testForm.get('endTime');
  
  if (startTimeControl?.errors?.['pastDate']) {
    this.snackBar.open('Start time cannot be in the past', 'Close', { duration: 3000 });
    const minTime = new Date();
    minTime.setSeconds(0, 0);
    this.setScheduleValues(minTime, new Date(minTime.getTime() + 60 * 60 * 1000));
  }
  
  // Trigger endTime validation when startTime changes
  if (endTimeControl?.value) {
    endTimeControl.updateValueAndValidity();
  }
}

  createTestForm(): FormGroup {
  return this.fb.group({
    title: ['', Validators.required],
    titleHi: [''],
    description: [''],
    startTime: ['', [Validators.required, this.futureDateValidator.bind(this)]],
    endTime: ['', [Validators.required, this.endTimeValidator.bind(this)]], // Add this
    startDate: [null, Validators.required],
    startHour: ['', Validators.required],
    startMinute: ['', Validators.required],
    endDate: [null, Validators.required],
    endHour: ['', Validators.required],
    endMinute: ['', Validators.required],
    duration: ['', [Validators.required, Validators.min(1)]],
    marksPerQuestion: [1, [Validators.required, Validators.min(1)]],
    negativeMarks: [0, [Validators.min(0)]],
    subject: ['']
  });
}

// Add endTime validator
endTimeValidator(control: FormControl): { [key: string]: any } | null {
  if (!control.value) return null;
  
  const endTime = new Date(control.value);
  const startTimeControl = this.testForm?.get('startTime');
  const startTime = startTimeControl?.value ? new Date(startTimeControl.value) : null;
  
  if (startTime && endTime <= startTime) {
    return { 'invalidEndTime': 'End time must be after start time' };
  }
  
  return null;
}

  subjectOptions(): string[] {
    return (this.qbankStore.masters()?.subjects || []).filter(subject => subject.trim().toLowerCase() !== 'essay');
  }

  ngOnInit() {
    this.qbankStore.initialize();
    this.loadUsageSources();
    this.loadAvailableQuestions().then(() => {
      this.loadTags();
      if (this.isEdit()) {
        this.populateForm(this.data.test);
      } else {
        if (this.data.startTime) {
          const start = new Date(this.data.startTime);
          const end = new Date(this.data.endTime || start.getTime() + (this.data.duration || 60) * 60000);
          this.setScheduleValues(start, end);
          this.testForm.patchValue({
            duration: this.data.duration || 60,
            title: this.data.title || '',
            titleHi: this.data.titleHi || ''
          });
        } else {
          this.setDefaultDateTime();
        }
      }
    });
  }

  private mergeUsage(questionIds: unknown, label: string): void {
    if (!Array.isArray(questionIds) || !label) return;
    const usage = new Map(this.usageByQuestion());
    for (const uid of questionIds) {
      if (typeof uid !== 'string') continue;
      const labels = usage.get(uid) || [];
      if (!labels.includes(label)) labels.push(label);
      usage.set(uid, labels);
    }
    this.usageByQuestion.set(usage);
  }

  private loadUsageSources(): void {
    const kind = this.data?.seriesKind === 'mains' ? 'mains' : 'pre';

    this.testService.getAllTests(kind).subscribe({
      next: (tests: any[]) => tests.forEach(test =>
        this.mergeUsage(test.questionUids, `Test: ${this.language.content(test.title, test.titleHi) || test._id}`))
    });

    const seriesEndpoint = kind === 'mains' ? '/mains-ts' : '/prelims-ts';
    this.http.get<{ data?: any[] }>(
      `${environment.apiUrl}${seriesEndpoint}/admin`,
      { params: { limit: 500 } }
    ).subscribe({
      next: response => (response.data || []).forEach((series: any) => {
        for (const testDate of series.testDates || []) {
          const exam = testDate.exam;
          this.mergeUsage(
            exam?.questionUids,
            `Test Series: ${this.language.content(series.name, series.nameHi) || 'Test Series'}`
          );
        }
      }),
      error: error => console.error('Unable to load test-series question usage:', error)
    });

    this.http.get<any>(`${environment.apiUrl}/qbank/state`).subscribe({
      next: state => {
        const qbankKind = kind === 'mains' ? 'MAINS' : 'PRELIMS';
        const meta = new Map(this.questionMetaByUid());
        for (const test of state?.tests || []) {
          if (test.status === 'draft' || test.kind !== qbankKind) continue;
          this.mergeUsage(
            test.questionIds,
            `Test: ${test.title || test.exam || test.id}`
          );
        }
        for (const question of state?.questions || []) {
          if (question.kind !== qbankKind || question.deleted) continue;
          meta.set(String(question.id), {
            exam: question.exam,
            subject: question.subject,
            paper: question.paper
          });
        }
        this.questionMetaByUid.set(meta);
      },
      error: error => console.error('Unable to load QBank test question usage:', error)
    });
  }

  getQuestionUsageLabels(question: Question): string[] {
    return this.usageByQuestion().get(question.uid) || [];
  }

  getQuestionMeta(question: Question): { exam?: string; subject?: string; paper?: string } {
    return this.questionMetaByUid().get(question.uid) || {
      exam: question.exam,
      subject: question.subject,
      paper: question.paper
    };
  }

  loadAvailableQuestions(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.questionsLoading.set(true);
      const isMains = this.data.seriesKind === 'mains';
      const request = isMains
        ? this.mainsQuestionService.getAllQuestions()
        : this.questionService.getAllQuestions();
      request.subscribe({
        next: (response: any) => {
          const questions: Question[] = (response.questions || []).map((q: any) => ({
            _id: q._id,
            uid: isMains ? String(q._id) : q.uid,
            question: {
              english: q.question?.english || '',
              hindi: q.question?.hindi || '',
              _id: q.question?._id
            },
            options: q.options || [],
            correctAnswer: q.correctAnswer,
            description: q.description,
            tags: (q.tags || [])
              .map((tag: string | { _id?: string }) => typeof tag === 'string' ? tag : String(tag?._id || ''))
              .filter(Boolean),
            isActive: q.isActive !== undefined ? q.isActive : true,
            createdAt: q.createdAt,
            updatedAt: q.updatedAt
          }));
          
          this.allQuestions.set(questions);
          this.filteredQuestions.set(questions);
          this.questionsLoading.set(false);
          resolve();
        },
        error: (error) => {
          console.error('Error loading questions:', error);
          this.snackBar.open('Error loading questions', 'Close', { duration: 3000 });
          this.questionsLoading.set(false);
          reject(error);
        }
      });
    });
  }

  populateForm(test: any) {
    const startTime = new Date(test.startTime);
    const endTime = new Date(test.endTime);
    this.setScheduleValues(startTime, endTime);

    this.testForm.patchValue({
      title: test.title,
      titleHi: test.titleHi || '',
      description: test.description,
      duration: test.duration,
    marksPerQuestion: test.marksPerQuestion || 1,
    negativeMarks: test.negativeMarks || 0,
    subject: test.subject || test.paper || ''
  });

  const questionUids = test.questionUids || [];
  this.setSelectedQuestionsFromUids(questionUids);
}

  setSelectedQuestionsFromUids(questionUids: string[]) {
    if (questionUids.length > 0) {
      const allQuestions = this.allQuestions();
      const selectedQuestions = allQuestions.filter(q => questionUids.includes(q.uid));
      this.selectedQuestions.set(selectedQuestions);
    }
  }

  loadTags() {
    this.tagsLoading.set(true);
    const isMains = this.data.seriesKind === 'mains';
    const request = isMains
      ? this.tagService.getTags('mains')
      : this.questionService.getTags();
    request.subscribe({
      next: (response: any) => {
        const tagRows = Array.isArray(response) ? response : (response?.data || []);
        const tags: Tag[] = tagRows.map((tag: any) => ({
          _id: tag._id,
          tag: tag.tag,
          types: tag.types || '',
          questionCount: 0
        }));
        this.calculateTagQuestionCounts(tags);
        this.tags.set(tags);
        this.tagsLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading tags:', error);
        this.tagsLoading.set(false);
      }
    });
  }

  calculateTagQuestionCounts(tags: Tag[]) {
    const allQuestions = this.allQuestions();
    tags.forEach(tag => {
      const count = allQuestions.filter(q => q.tags.includes(tag._id)).length;
      tag.questionCount = count;
    });
    const noneQuestions = allQuestions.filter(q => !q.tags || q.tags.length === 0);
    if (noneQuestions.length > 0) {
      tags.push({ _id: 'none', tag: 'None', questionCount: noneQuestions.length });
    }
  }

  // Filter by Tag functionality
  toggleTagFilter() {
    this.showTagFilter.set(!this.showTagFilter());
  }

  applyTagFilter(tag: Tag) {
    this.currentFilterTag.set(tag.tag);
    this.showTagFilter.set(false);
    const allQuestions = this.allQuestions();
    let filtered: Question[];
    
    if (tag._id === 'none') {
      filtered = allQuestions.filter(q => !q.tags || q.tags.length === 0);
    } else {
      filtered = allQuestions.filter(q => q.tags && q.tags.includes(tag._id));
    }
    
    this.filteredQuestions.set(filtered);
    this.snackBar.open(`Filtered by tag: ${tag.tag} (${filtered.length} questions)`, 'Close', { duration: 3000 });
  }

  clearTagFilter() {
    this.currentFilterTag.set(null);
    this.showTagFilter.set(false);
    this.filteredQuestions.set(this.allQuestions());
    this.snackBar.open('Tag filter cleared', 'Close', { duration: 2000 });
  }

  getQuestionTags(question: Question): string {
    if (!question.tags || question.tags.length === 0) return 'None';
    const allTags = this.tags();
    const tagNames = question.tags
      .map(tagId => {
        const tag = allTags.find(t => t._id === tagId);
        return tag ? tag.tag : 'Unknown';
      })
      .filter(tagName => tagName !== 'Unknown');
    return tagNames.length > 0 ? tagNames.join(', ') : 'None';
  }

  // Available questions for display
  availableQuestions(): Question[] {
    return this.filteredQuestions();
  }

  // Add by UID functionality
  toggleAddByUid() {
    this.showAddByUid.set(!this.showAddByUid());
    if (this.showAddByUid()) this.showAddByType.set(false);
    if (!this.showAddByUid()) {
      this.uidTextareaValue.set('');
    }
  }

  toggleAddByType() {
    this.showAddByType.set(!this.showAddByType());
    if (this.showAddByType()) this.showAddByUid.set(false);
    if (!this.showAddByType()) this.selectedQuestionType.set('');
  }

  questionTypes(): string[] {
    return [...new Set(
      this.tags()
        .map(tag => String(tag.types || '').trim())
        .filter(type => type.length > 0)
    )].sort((a, b) => a.localeCompare(b));
  }

  getQuestionsByType(type: string): Question[] {
    return this.allQuestions().filter(question =>
      (question.tags || []).some((tagRef: any) => {
        if (typeof tagRef === 'object') {
          const objectType = String(tagRef.types || '').trim();
          if (objectType) return objectType === type;
        }
        const tagId = typeof tagRef === 'object' ? String(tagRef._id || '') : String(tagRef || '');
        const tagName = typeof tagRef === 'object' ? String(tagRef.tag || '') : '';
        const matchedTag = this.tags().find(tag =>
          String(tag._id) === tagId || (!!tagName && tag.tag === tagName)
        );
        return matchedTag?.types === type;
      })
    );
  }

  getQuestionCountByType(): number {
    const type = this.selectedQuestionType();
    return type ? this.getQuestionsByType(type).length : 0;
  }

  processQuestionsByType() {
    const type = this.selectedQuestionType();
    if (!type) return;

    const existingUids = new Set(this.selectedQuestions().map(question => question.uid));
    const newQuestions = this.getQuestionsByType(type)
      .filter(question => !existingUids.has(question.uid));

    if (newQuestions.length > 0) {
      const updatedQuestions = [...this.selectedQuestions(), ...newQuestions];
      this.selectedQuestions.set(updatedQuestions);
      this.temporarilySelectedUids.set(updatedQuestions.map(question => question.uid));
    }

    this.snackBar.open(
      newQuestions.length > 0
        ? `Added ${newQuestions.length} question(s) for type: ${type}`
        : `No new questions found for type: ${type}`,
      'Close',
      { duration: 4000 }
    );
    this.toggleAddByType();
  }

  onUidTextareaChange(event: Event) {
    const value = (event.target as HTMLTextAreaElement).value;
    this.uidTextareaValue.set(value);
  }

  async processUids() {
    const textareaValue = this.uidTextareaValue().trim();
    
    if (!textareaValue) {
      this.snackBar.open('Please enter at least one UID', 'Close', { duration: 2000 });
      return;
    }
    
    const uids = textareaValue
      .split(/[\n,]+/)
      .map(uid => uid.trim())
      .filter(uid => uid.length > 0);
    
    if (uids.length === 0) {
      this.snackBar.open('No valid UIDs found', 'Close', { duration: 2000 });
      return;
    }
    
    this.uidProcessingStatus.set('loading');
    
    try {
      const allQuestions = this.allQuestions();
      const foundQuestions: Question[] = [];
      const notFoundUids: string[] = [];
      const duplicateUids: string[] = [];
      const currentSelectedUids = this.selectedQuestions().map(q => q.uid);
      
      uids.forEach(uid => {
        const question = allQuestions.find(q => q.uid === uid);
        if (question) {
          if (currentSelectedUids.includes(uid)) {
            duplicateUids.push(uid);
          } else {
            foundQuestions.push(question);
          }
        } else {
          notFoundUids.push(uid);
        }
      });
      
      let message = '';
      
      if (foundQuestions.length > 0) {
        const updatedQuestions = [...this.selectedQuestions(), ...foundQuestions];
        this.selectedQuestions.set(updatedQuestions);
        message += `Added ${foundQuestions.length} question(s) to test. `;
      }
      
      if (duplicateUids.length > 0) {
        message += `${duplicateUids.length} question(s) already exist in test. `;
      }
      
      if (notFoundUids.length > 0) {
        message += `${notFoundUids.length} UID(s) not found.`;
      }
      
      if (foundQuestions.length === 0 && duplicateUids.length === 0 && notFoundUids.length > 0) {
        message = 'No valid questions found. Check the UIDs and try again.';
      }
      
      this.snackBar.open(message, 'Close', { duration: 5000 });
      
      // Clear and close
      setTimeout(() => {
        this.showAddByUid.set(false);
        this.uidTextareaValue.set('');
        this.uidProcessingStatus.set('idle');
      }, 1000);
      
    } catch (error) {
      console.error('Error processing UIDs:', error);
      this.snackBar.open('Error processing UIDs', 'Close', { duration: 3000 });
      this.uidProcessingStatus.set('idle');
    }
  }

  getUidCount(): number {
    const textareaValue = this.uidTextareaValue().trim();
    if (!textareaValue) return 0;
    return textareaValue
      .split(/[\n,]+/)
      .map(uid => uid.trim())
      .filter(uid => uid.length > 0)
      .length;
  }

  clearUids() {
    this.uidTextareaValue.set('');
    this.uidProcessingStatus.set('idle');
  }

  // Question selection methods
  // isQuestionSelected(uid: string): boolean {
  //   return this.temporarilySelectedUids().includes(uid);
  // }

  onSelectionChange(selectedUids: string[]) {
    this.temporarilySelectedUids.set(selectedUids);
  }

  isAllFilteredSelected(): boolean {
    const filteredQuestions = this.filteredQuestions();
    const tempSelectedUids = this.temporarilySelectedUids();
    if (filteredQuestions.length === 0) return false;
    return filteredQuestions.every(q => tempSelectedUids.includes(q.uid));
  }

  toggleSelectAll() {
    const filteredQuestions = this.filteredQuestions();
    const filteredUids = filteredQuestions.map(q => q.uid);
    const currentTempUids = this.temporarilySelectedUids();
    
    if (this.isAllFilteredSelected()) {
      // Deselect all filtered
      const remaining = currentTempUids.filter(uid => !filteredUids.includes(uid));
      this.temporarilySelectedUids.set(remaining);
    } else {
      // Select all filtered
      const allSelectedUids = [...new Set([...currentTempUids, ...filteredUids])];
      this.temporarilySelectedUids.set(allSelectedUids);
    }
  }

  addSelectedToTest() {
    const tempSelectedUids = this.temporarilySelectedUids();
    
    if (tempSelectedUids.length === 0) {
      this.snackBar.open('No questions selected', 'Close', { duration: 2000 });
      return;
    }
    
    const allQuestions = this.allQuestions();
    const currentSelectedUids = this.selectedQuestions().map(q => q.uid);
    
    const newQuestions = allQuestions.filter(q => 
      tempSelectedUids.includes(q.uid) && !currentSelectedUids.includes(q.uid)
    );
    
    const duplicateCount = tempSelectedUids.filter(uid => currentSelectedUids.includes(uid)).length;
    
    if (newQuestions.length > 0) {
      const updatedQuestions = [...this.selectedQuestions(), ...newQuestions];
      this.selectedQuestions.set(updatedQuestions);
      
      let message = `Added ${newQuestions.length} question(s) to test`;
      if (duplicateCount > 0) {
        message += ` (${duplicateCount} already in test)`;
      }
      
      this.snackBar.open(message, 'Close', { duration: 3000 });
      this.temporarilySelectedUids.set([]);
    } else if (duplicateCount > 0) {
      this.snackBar.open(`All selected questions already exist in test`, 'Close', { duration: 3000 });
    }
  }

  clearAll() {
    this.selectedQuestions.set([]);
    this.temporarilySelectedUids.set([]);
    this.snackBar.open('All questions removed from test', 'Close', { duration: 2000 });
  }

  removeQuestion(index: number) {
    const currentSelectedQuestions = [...this.selectedQuestions()];
    const questionToRemove = currentSelectedQuestions[index];
    
    currentSelectedQuestions.splice(index, 1);
    this.selectedQuestions.set(currentSelectedQuestions);
    
    const currentTempUids = this.temporarilySelectedUids();
    const updatedTempUids = currentTempUids.filter(uid => uid !== questionToRemove.uid);
    this.temporarilySelectedUids.set(updatedTempUids);
    
    this.snackBar.open('Question removed from test', 'Close', { duration: 2000 });
  }

  getQuestionDisplayText(question: Question): string {
    return question.question.english;
  }

  getOptionLetter(index: number): string {
    return String.fromCharCode(65 + index);
  }

  canSave(): boolean {
    if (this.selectedQuestions().length === 0) return false;
    return ['title', 'startTime', 'endTime', 'duration', 'marksPerQuestion']
      .every(name => this.testForm.get(name)?.valid);
  }

  onSubmit() {
    if (this.canSave()) {
      this.loading.set(true);
      
      const formValue = this.testForm.value;
      const subject = typeof formValue.subject === 'string' ? formValue.subject.trim() : '';
      const isEssay = /^essay$/i.test(subject);
      const seriesKind = this.data.seriesKind === 'mains' ? 'mains' : 'pre';
      const testData: any = {
        title: formValue.title,
        titleHi: formValue.titleHi || '',
        description: formValue.description,
        startTime: new Date(formValue.startTime).toISOString(),
        endTime: new Date(formValue.endTime).toISOString(),
        duration: formValue.duration,
        marksPerQuestion: formValue.marksPerQuestion,
        negativeMarks: formValue.negativeMarks,
        questionUids: this.selectedQuestions().map(q => q.uid),
        subject,
        paper: isEssay ? 'Essay' : (/^essay$/i.test(this.data.test?.paper) ? '' : (this.data.test?.paper || '')),
        qbankKind: seriesKind
      };

      const seriesId = this.data.seriesId;
      const slotId = this.data.slotId;
      const operation = seriesId && slotId
        ? this.testService.saveSeriesPaper(seriesKind, seriesId, slotId, testData)
        : this.isEdit()
          ? this.testService.updateTest(this.data.test._id, testData)
          : this.testService.createTest(testData);

      operation.subscribe({
        next: () => {
          this.snackBar.open(`Test ${this.isEdit() || (seriesId && slotId) ? 'updated' : 'created'} successfully`, 'Close', { duration: 3000 });
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.loading.set(false);
          console.error('Error:', error);
          this.snackBar.open(`Error ${this.isEdit() ? 'updating' : 'creating'} test: ${error.error?.message || 'Unknown error'}`, 'Close', { duration: 3000 });
        },
        complete: () => {
          this.loading.set(false);
        }
      });
    } else if (this.selectedQuestions().length === 0) {
      this.snackBar.open('Please add at least one question to the test', 'Close', { duration: 3000 });
    } else {
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
    }
  }

  onCancel() {
    this.dialogRef.close(false);
  }
  // Add this method to your component class
isQuestionInTest(uid: string): boolean {
  return this.selectedQuestions().some(q => q.uid === uid);
}

// Update the isQuestionSelected method to show checkmark for both temporarily selected AND already in test
isQuestionSelected(uid: string): boolean {
  return this.temporarilySelectedUids().includes(uid) || 
         this.selectedQuestions().some(q => q.uid === uid);
}

}