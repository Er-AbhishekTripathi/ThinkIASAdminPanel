import { Component, Input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Shows saved editor content to students: <app-rich-view [html]="article.content"></app-rich-view>
 * Use this in place of [innerHTML], because Angular removes colours, sizes and alignment there.
 */
@Component({
  selector: 'app-rich-view',
  standalone: true,
  template: `<div class="re-content" [innerHTML]="safe"></div>`,
})
export class RichViewComponent {
  safe: SafeHtml = '';
  constructor(private sanitizer: DomSanitizer) {}
  @Input() set html(value: string | null | undefined) {
    const lib = (window as any).RichEditor;
    // Cleaned with DOMPurify first. If the script is missing, Angular's own cleaning applies.
    this.safe = lib && (window as any).DOMPurify ? this.sanitizer.bypassSecurityTrustHtml(lib.clean(value ?? '').innerHTML) : (value ?? '');
  }
}
