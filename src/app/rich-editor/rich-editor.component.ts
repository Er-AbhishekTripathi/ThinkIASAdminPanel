import { AfterViewInit, Component, ElementRef, EventEmitter, Input, NgZone, OnDestroy, Output, ViewChild, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface EditorTemplate { name: string; html: string; }

/**
 * Works like any form field:
 *   <app-rich-editor formControlName="content"></app-rich-editor>
 *   <app-rich-editor [(ngModel)]="html"></app-rich-editor>
 */
@Component({
  selector: 'app-rich-editor',
  standalone: true,
  template: `<div #host [style.height]="height"></div>`,
  styles: [`:host{display:block;border:1px solid #cfd6e2;border-radius:6px;overflow:hidden}`],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RichEditorComponent), multi: true }],
})
export class RichEditorComponent implements AfterViewInit, OnDestroy, ControlValueAccessor {
  @Input() height = '520px';
  @Input() placeholder = 'Start writing, or paste from Word';
  @Input() label = 'Document text';
  @Input() templates: EditorTemplate[] = [];
  /** Leave out to show every button. Example: ['bold','italic','|','ul','ol','|','link','image','table'] */
  @Input() toolbar?: string[];
  /** Sends an image to your server and returns its address. Without it, images are stored inside the HTML. */
  @Input() uploadImage?: (file: File) => Promise<string>;
  @Output() ready = new EventEmitter<any>();

  @ViewChild('host', { static: true }) private host!: ElementRef<HTMLElement>;
  private editor: any = null;
  private value = '';
  private disabled = false;
  private onChange: (html: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private zone: NgZone) {}

  ngAfterViewInit(): void { this.build(); }

  private build(): void {
    const lib = (window as any).RichEditor;
    if (!lib) { console.error('rich-editor.js is not loaded. Add it to "scripts" in angular.json and restart ng serve.'); return; }
    this.zone.runOutsideAngular(() => {
      this.editor?.destroy();
      this.editor = lib.create(this.host.nativeElement, {
        html: this.value,
        placeholder: this.placeholder,
        label: this.label,
        templates: this.templates,
        toolbar: this.toolbar,
        readOnly: this.disabled,
        uploadImage: this.uploadImage,
        onChange: (html: string) => { this.value = html; this.zone.run(() => this.onChange(html)); },
      });
      this.host.nativeElement.addEventListener('focusout', this.touched);
    });
    this.ready.emit(this.editor);
  }

  private touched = () => {
    // Save the last words typed before the field loses focus.
    if (this.editor?.timer) this.editor.commit();
    this.zone.run(() => this.onTouched());
  };

  writeValue(html: string | null): void {
    const next = html ?? '';
    if (next === this.value && this.editor) return;
    this.value = next;
    if (this.editor) { const report = this.onChange; this.onChange = () => {}; this.editor.setData(next); this.value = next; this.onChange = report; }
  }
  registerOnChange(fn: (html: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(off: boolean): void { if (off === this.disabled) return; this.disabled = off; if (this.editor) this.build(); }

  ngOnDestroy(): void { this.host.nativeElement.removeEventListener('focusout', this.touched); this.editor?.destroy(); this.editor = null; }
}
