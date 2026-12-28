import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface QuestionUsageInfoDialogData {
  usages: string[];
}

@Component({
  selector: 'app-question-usage-info-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <section class="usage-dialog">
      <header class="dialog-header">
        <div class="header-icon"><mat-icon>quiz</mat-icon></div>
        <div class="header-copy">
          <span class="eyebrow">QUESTION BANK</span>
          <h2 id="question-usage-title" class="dialog-title">Question usage</h2>
        </div>
        <button mat-icon-button type="button" mat-dialog-close aria-label="Close dialog" class="close-button">
          <mat-icon>close</mat-icon>
        </button>
      </header>

      <div class="dialog-content">
        <div class="usage-summary">
          <mat-icon>info</mat-icon>
          <div>
            <strong>Already used in {{ data.usages.length }} {{ data.usages.length === 1 ? 'place' : 'places' }}</strong>
            <span>This question is included in the following:</span>
          </div>
        </div>

        <ul class="usage-list">
          <li *ngFor="let usage of data.usages"
              class="usage-row"
              [class.exam]="isExamUsage(usage)"
              [class.series]="isSeriesUsage(usage)">
            <span class="usage-icon">
              <mat-icon>{{ usageIcon(usage) }}</mat-icon>
            </span>
            <span class="usage-copy">
              <span class="usage-type">
                {{ usageType(usage) }}
                <span class="draft-label" *ngIf="isDraftUsage(usage)">DRAFT</span>
              </span>
              <strong>{{ usageName(usage) }}</strong>
            </span>
          </li>
        </ul>
      </div>

      <footer class="dialog-footer">
        <span>This is for your information only. You can continue adding the question.</span>
        <button mat-flat-button color="primary" type="button" mat-dialog-close>Close</button>
      </footer>
    </section>
  `,
  styles: [`
    :host{display:block;width:100%;max-width:560px;box-sizing:border-box;color:#1f3448}
    .usage-dialog{display:flex;max-height:calc(100vh - 24px);flex-direction:column;overflow:hidden;border-radius:14px;background:#fff}
    .dialog-header{display:flex;align-items:center;gap:12px;padding:12px 18px 11px;border-bottom:1px solid #e8edf2;background:linear-gradient(120deg,#f3f8fb,#fff)}
    .header-icon{display:grid;width:38px;height:38px;flex:0 0 38px;place-items:center;border-radius:11px;background:#e4f0f3;color:#23758a}
    .header-icon mat-icon{width:20px;height:20px;font-size:20px}
    .header-copy{min-width:0;flex:1}
    .eyebrow{color:#28778c;font-size:10px;font-weight:800;letter-spacing:.09em}
    .dialog-title{margin:2px 0 0;padding:0;color:#173b50;font-size:19px;font-weight:750;line-height:1.25}
    .close-button{flex:0 0 auto;color:#70818c}
    .dialog-content{min-height:0;flex:1 1 auto;overflow-y:auto;padding:12px 18px 10px;overscroll-behavior:contain}
    .usage-summary{display:flex;align-items:flex-start;gap:9px;margin-bottom:8px}
    .usage-summary>mat-icon{width:18px;height:18px;margin-top:1px;color:#377e91;font-size:18px}
    .usage-summary div{display:grid;gap:2px}
    .usage-summary strong{color:#263e51;font-size:13px}
    .usage-summary span{color:#687989;font-size:12px;line-height:1.45}
    .usage-list{display:grid;gap:7px;margin:0;padding:0;list-style:none}
    .usage-row{display:flex;align-items:center;gap:10px;min-width:0;padding:6px 10px;border:1px solid #e4eaf0;border-radius:9px;background:#fbfcfe}
    .usage-row.exam{border-color:#dce7f4;background:#f7faff}
    .usage-row.series{border-color:#dbe9e5;background:#f7fbf9}
    .usage-icon{display:grid;width:28px;height:28px;flex:0 0 28px;place-items:center;border-radius:7px;background:#e8eefb;color:#4b61a0}
    .usage-row.exam .usage-icon{background:#e7eff9;color:#315e91}
    .usage-row.series .usage-icon{background:#e5f2ed;color:#32745d}
    .usage-icon mat-icon{width:17px;height:17px;font-size:17px}
    .usage-copy{display:grid;min-width:0;gap:3px}
    .usage-type{display:flex;align-items:center;gap:7px;color:#718091;font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase}
    .usage-copy strong{overflow-wrap:anywhere;color:#263c50;font-size:12px;font-weight:700;line-height:1.35}
    .draft-label{padding:2px 6px;border-radius:4px;background:#fff2d6;color:#93600a;font-size:9px;letter-spacing:.04em}
    .dialog-footer{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:12px;padding:9px 18px 11px;border-top:1px solid #edf0f3;background:#fff}
    .dialog-footer>span{color:#73818e;font-size:11px;line-height:1.4}
    .dialog-footer button{min-width:82px;height:36px;flex:0 0 auto;border-radius:8px;padding:0 18px;font-size:12px;font-weight:500;letter-spacing:0;text-transform:none;line-height:36px}
    @media(max-width:480px){:host{width:calc(100vw - 28px)}.dialog-header{padding:13px 15px}.dialog-content{padding:13px 15px}.dialog-footer{align-items:flex-start;flex-direction:column;padding:10px 15px 13px}.dialog-footer button{align-self:flex-end}}
  `]
})
export class QuestionUsageInfoDialogComponent {
  readonly data = inject<QuestionUsageInfoDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<QuestionUsageInfoDialogComponent>);

  isSeriesUsage(usage: string): boolean {
    return usage.includes('Test Series:');
  }

  isExamUsage(usage: string): boolean {
    return usage.startsWith('Used in ');
  }

  usageType(usage: string): string {
    if (this.isExamUsage(usage)) return 'Exam';
    if (this.isSeriesUsage(usage)) return 'Test Series';
    return 'Manage Test';
  }

  usageIcon(usage: string): string {
    if (this.isExamUsage(usage)) return 'school';
    if (this.isSeriesUsage(usage)) return 'library_books';
    return 'assignment';
  }

  isDraftUsage(usage: string): boolean {
    return usage.startsWith('Draft ');
  }

  usageName(usage: string): string {
    return usage.replace(/^(?:Used in |(?:Draft )?(?:Test Series|Test):\s*)/, '');
  }
}
