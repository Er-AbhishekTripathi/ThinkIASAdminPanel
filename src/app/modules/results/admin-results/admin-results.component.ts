// admin-results.component.ts - UPDATED WITH LANGUAGE SUPPORT
import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatRadioModule } from '@angular/material/radio';
import { FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Test, TestService, TestAnalytics, TestRanking } from '../../../shared/services/test.service';
import { AuthService } from '../../../shared/services/auth.service';
import { LanguageService } from '../../../shared/i18n/language.service';

interface AdminResultRow extends Omit<TestRanking, 'percentage'> {
  percentage: number;
}

@Component({
  selector: 'app-admin-results',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatTableModule,
    MatTabsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatFormFieldModule,
    MatRadioModule
  ],
  templateUrl: './admin-results.component.html',
  styleUrl: './admin-results.component.css'
})
export class AdminResultsComponent implements OnInit {
  private testService = inject(TestService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly language = inject(LanguageService);

  allTests = signal<Test[]>([]);
  selectedTestId = signal<string>('');
  rankings = signal<AdminResultRow[]>([]);
  resultSummary = computed(() => {
    const results = this.rankings();
    const total = results.length;
    return {
      total,
      averagePercentage: total ? results.reduce((sum, result) => sum + result.percentage, 0) / total : 0,
      highestPercentage: results.reduce((highest, result) => Math.max(highest, result.percentage), 0),
      averageTime: total ? results.reduce((sum, result) => sum + result.timeTaken, 0) / total : 0
    };
  });
  analytics = signal<TestAnalytics | null>(null);
  loading = signal(false);
  analyticsLoading = signal(false);
  resultsError = signal<string | null>(null);
  exportError = signal<string | null>(null);
  selectedLanguage: 'english' | 'hindi' = 'english';

  // Table columns
  rankingColumns: string[] = ['rank', 'test', 'student', 'score', 'percentage', 'timeTaken', 'submittedAt'];
  analyticsColumns: string[] = ['question', 'correctAnswers', 'incorrectAnswers', 'correctPercentage'];

  ngOnInit() {
    this.loadAllTests();
    this.route.queryParams.subscribe(params => {
      const testId = params['testId'] || '';
      this.selectedTestId.set(testId);
      if (testId) {
        this.loadTestResults(testId);
        this.loadTestAnalytics(testId);
      } else {
        this.loadRecentResults();
      }
    });
  }

  loadAllTests() {
    this.testService.getAllTests().subscribe({
      next: (tests) => {
        this.allTests.set(tests);
      },
      error: (error) => {
        console.error('Error loading tests:', error);
      }
    });
  }

  onTestSelectionChange(testId: string) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { testId: testId || null },
      queryParamsHandling: 'merge'
    });
  }

  loadRecentResults() {
    this.loading.set(true);
    this.resultsError.set(null);
    this.analytics.set(null);
    this.analyticsLoading.set(false);
    this.testService.getAllResults().subscribe({
      next: (results) => {
        this.rankings.set(results
          .map(result => ({ ...result, percentage: Number(result.percentage) || 0 }))
          .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()));
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading recent results:', error);
        this.resultsError.set('Unable to load recent test results. Please try again.');
        this.loading.set(false);
      }
    });
  }

  loadTestResults(testId: string) {
    this.loading.set(true);
    this.resultsError.set(null);
    this.testService.getTestResults(testId).subscribe({
      next: (results) => {
        const selectedTest = this.allTests().find(test => test._id === testId);
        this.rankings.set(results.map(result => ({
          ...result,
          percentage: Number(result.percentage) || 0,
          test: result.test || (selectedTest ? {
            _id: selectedTest._id,
            title: selectedTest.title,
            titleHi: selectedTest.titleHi,
            startTime: selectedTest.startTime
          } : null)
        })));
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading results:', error);
        this.resultsError.set('Unable to load results for this test. Please try again.');
        this.loading.set(false);
      }
    });
  }

  loadTestAnalytics(testId: string) {
    this.analyticsLoading.set(true);
    this.analytics.set(null);
    this.testService.getTestAnalytics(testId).subscribe({
      next: (analytics) => {
        this.analytics.set(analytics);
        this.analyticsLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading analytics:', error);
        this.analyticsLoading.set(false);
      }
    });
  }

  // Language-specific text getters
  getQuestionText(question: any): string {
    if (!question) return '';
    return question[this.selectedLanguage] || question.english || '';
  }

  getDescriptionText(stat: any): string {
    if (!stat || !stat.description) return '';
    return stat.description[this.selectedLanguage] || stat.description.english || '';
  }

  hasDescription(stat: any): boolean {
    return !!(stat?.description && 
             (stat.description[this.selectedLanguage] || stat.description.english));
  }

  getRankColor(rank: number): string {
    if (rank === 1) return 'gold';
    if (rank === 2) return 'silver';
    if (rank === 3) return '#cd7f32'; // bronze
    return '#64748b';
  }

  // Helper method to determine percentage class
  getPercentageClass(percentage: number): string {
    if (percentage >= 70) return 'high-percentage';
    if (percentage >= 40) return 'medium-percentage';
    return 'low-percentage';
  }

  getResultTone(percentage: number): string {
    if (percentage >= 80) return 'score-high';
    if (percentage >= 60) return 'score-medium';
    return 'score-low';
  }

  getTestTitle(result: AdminResultRow): string {
    if (result.test && typeof result.test === 'object' && result.test.title) {
      const test = this.allTests().find(item => item._id === result.test?._id) || result.test;
      return this.language.content(test.title, test.titleHi);
    }
    return this.selectedTestTitle() || 'Unknown test';
  }

  selectedTestTitle(): string {
    const test = this.allTests().find(item => item._id === this.selectedTestId());
    return test ? this.language.content(test.title, test.titleHi) : '';
  }

  getStudentInitial(result: AdminResultRow): string {
    return result.student?.fullName?.trim().charAt(0).toUpperCase() || 'S';
  }

  exportResults(format: 'excel' | 'pdf') {
    const rankings = this.rankings();
    if (rankings.length === 0) return;

    this.exportError.set(null);
    try {
      const headers = ['Rank', 'Test', 'Student Name', 'Email', 'Score', 'Total Marks', 'Percentage (%)', 'Time Taken (s)', 'Submitted At'];
      const rows = rankings.map(result => ({
        Rank: result.rank || '',
        Test: this.getTestTitle(result),
        'Student Name': result.student?.fullName || 'Unknown student',
        Email: result.student?.email || '',
        Score: result.score,
        'Total Marks': result.totalMarks,
        'Percentage (%)': Number(result.percentage),
        'Time Taken (s)': result.timeTaken,
        'Submitted At': result.submittedAt ? new Date(result.submittedAt).toLocaleString() : ''
      }));
      const testTitle = this.allTests().find(test => test._id === this.selectedTestId())?.title;
      const safeName = (testTitle || 'recent').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const fileBase = `test-results-${safeName || this.selectedTestId() || 'recent'}`;

      if (format === 'excel') {
        const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
        worksheet['!cols'] = [{ wch: 8 }, { wch: 30 }, { wch: 24 }, { wch: 30 }, { wch: 10 }, { wch: 13 }, { wch: 15 }, { wch: 15 }, { wch: 22 }];
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Test Results');
        XLSX.writeFile(workbook, `${fileBase}.xlsx`);
        return;
      }

      const pdf = new jsPDF({ orientation: 'landscape' });
      pdf.setFontSize(16);
      pdf.text(testTitle ? `Test Results - ${testTitle}` : 'Recent Test Results', 14, 15);
      pdf.setFontSize(9);
      pdf.text(`${rows.length} submissions`, 14, 21);
      autoTable(pdf, {
        head: [headers],
        body: rows.map(row => headers.map(header => String(row[header as keyof typeof row] ?? ''))),
        startY: 26,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [57, 73, 171] }
      });
      pdf.save(`${fileBase}.pdf`);
    } catch (error) {
      console.error(`Unable to export results as ${format}:`, error);
      this.exportError.set(`Unable to generate the ${format === 'excel' ? 'Excel' : 'PDF'} report. Please try again.`);
    }
  }
}