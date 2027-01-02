import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RichEditorComponent } from '../../../rich-editor/rich-editor.component';
import { RichEditorUploadService } from '../../../rich-editor/rich-editor-upload.service';
import { environment } from '../../../../environment/environment';
import { TranslatePipe } from '../../i18n/translate.pipe';

interface SharedInstructions {
  en?: { html?: string };
  hi?: { html?: string };
}

export interface TestSeriesIntroductionDialogData {
  intro: string;
  introHi: string;
  loadSharedInstructions?: boolean;
  contextLabel?: string;
  requireBothLanguages?: boolean;
}

export interface TestSeriesIntroductionDialogResult {
  intro: string;
  introHi: string;
}

@Component({
  selector: 'app-test-series-introduction-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatDialogModule, MatIconModule, RichEditorComponent, TranslatePipe],
  templateUrl: './test-series-introduction-dialog.component.html',
  styleUrl: './test-series-introduction-dialog.component.css'
})
export class TestSeriesIntroductionDialogComponent implements OnInit {
  readonly data = inject<TestSeriesIntroductionDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<TestSeriesIntroductionDialogComponent, TestSeriesIntroductionDialogResult>);
  private readonly http = inject(HttpClient);
  private readonly richEditorUpload = inject(RichEditorUploadService);
  readonly uploadEditorImage = (file: File): Promise<string> => this.richEditorUpload.upload(file);

  intro = this.data.intro || '';
  introHi = this.data.introHi || '';
  loadingSharedInstructions = false;
  sharedInstructionsError = '';
  validationError = '';

  ngOnInit(): void {
    if (this.data.loadSharedInstructions === false || (this.intro && this.introHi)) return;

    this.loadingSharedInstructions = true;
    this.http.get<SharedInstructions>(`${environment.apiUrl}/pdf/question-paper-instructions`, {
      withCredentials: true
    }).subscribe({
      next: instructions => {
        if (!this.intro) this.intro = instructions.en?.html || '';
        if (!this.introHi) this.introHi = instructions.hi?.html || '';
        this.loadingSharedInstructions = false;
      },
      error: error => {
        console.error('Could not load shared question-paper instructions for the test-series introduction.', error);
        this.sharedInstructionsError = 'Could not load the shared introduction. You can still enter the content manually.';
        this.loadingSharedInstructions = false;
      }
    });
  }

  save(): void {
    if (this.loadingSharedInstructions) return;
    if (this.data.requireBothLanguages && (!this.intro.trim() || !this.introHi.trim())) {
      this.validationError = 'Enter the English and Hindi instructions before saving.';
      return;
    }
    this.dialogRef.close({ intro: this.intro, introHi: this.introHi });
  }
}
