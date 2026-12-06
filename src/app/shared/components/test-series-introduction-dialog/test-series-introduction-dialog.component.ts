import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { TranslatePipe } from '../../i18n/translate.pipe';

export interface TestSeriesIntroductionDialogData {
  intro: string;
  introHi: string;
}

export type TestSeriesIntroductionDialogResult = TestSeriesIntroductionDialogData;

@Component({
  selector: 'app-test-series-introduction-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatDialogModule, MatIconModule, CKEditorModule, TranslatePipe],
  templateUrl: './test-series-introduction-dialog.component.html',
  styleUrl: './test-series-introduction-dialog.component.css'
})
export class TestSeriesIntroductionDialogComponent {
  readonly data = inject<TestSeriesIntroductionDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<TestSeriesIntroductionDialogComponent, TestSeriesIntroductionDialogResult>);
  readonly Editor = ClassicEditor;
  readonly editorConfig = {
    toolbar: [
      'heading', '|', 'bold', 'italic', '|',
      'bulletedList', 'numberedList', '|',
      'insertTable', 'blockQuote', '|', 'undo', 'redo'
    ],
    table: {
      contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells']
    }
  };

  intro = this.data.intro || '';
  introHi = this.data.introHi || '';

  save(): void {
    this.dialogRef.close({ intro: this.intro, introHi: this.introHi });
  }
}
