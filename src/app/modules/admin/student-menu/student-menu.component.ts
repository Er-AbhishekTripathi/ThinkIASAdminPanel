import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface StudentMenuRow {
  _id?: string;
  key?: string;
  name: string;
  nameHi: string;
  path: string;
  icon: string;
  parentKey: string;
  sortOrder: number;
  visible: boolean;
  studentTypes: string[];
  queryParams: Record<string, string>;
  expandKind: string;
  depth?: number;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './student-menu.component.html',
  styleUrls: ['./student-menu.component.css']
})
export class StudentMenuComponent implements OnInit {
  private http = inject(HttpClient);
  readonly types = ['fresh', 'pre', 'mains', 'combo'];
  readonly expandKinds = [
    { value: '', label: 'None' },
    { value: 'optional_mentorship', label: 'Optional subjects (mentorship)' },
    { value: 'optional_series', label: 'Optional subjects (test series)' },
    { value: 'essay', label: 'Essay (paper=Essay)' },
    { value: 'qualifying', label: 'Qualifying papers' }
  ];
  menus: StudentMenuRow[] = [];
  form: StudentMenuRow | null = null;
  queryParamsText = '{}';
  error = '';
  message = '';
  saving = false;
  filterType = '';

  ngOnInit() {
    this.load();
  }

  get rows(): StudentMenuRow[] {
    const byParent = new Map<string, StudentMenuRow[]>();
    this.menus.forEach(menu => {
      const parent = menu.parentKey || '';
      if (!byParent.has(parent)) byParent.set(parent, []);
      byParent.get(parent)!.push(menu);
    });
    byParent.forEach(list => list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name)));
    const walk = (parent: string, depth: number): StudentMenuRow[] =>
      (byParent.get(parent) || []).flatMap(item => [{ ...item, depth }, ...walk(item.key || '', depth + 1)]);
    const tree = walk('', 0);
    if (!this.filterType) return tree;
    return tree.filter(item => item.studentTypes?.includes(this.filterType));
  }

  parentOptions(): StudentMenuRow[] {
    const currentKey = this.form?._id ? this.form.key : '';
    return this.rows.filter(item => item.key && item.key !== currentKey);
  }

  load() {
    this.error = '';
    this.http.get<{ success: boolean; data: StudentMenuRow[] }>(`${environment.apiUrl}/student-menus`).subscribe({
      next: response => { this.menus = response.data || []; },
      error: err => { this.error = err.error?.message || 'Unable to load student menus.'; }
    });
  }

  edit(menu?: Partial<StudentMenuRow>) {
    this.error = '';
    this.message = '';
    this.form = {
      name: '',
      nameHi: '',
      path: '',
      icon: 'menu',
      parentKey: '',
      sortOrder: 0,
      visible: true,
      queryParams: {},
      expandKind: '',
      ...menu,
      studentTypes: [...(menu?.studentTypes || this.types)]
    };
    this.queryParamsText = JSON.stringify(this.form.queryParams || {}, null, 2);
  }

  toggleType(type: string) {
    if (!this.form) return;
    const selected = new Set(this.form.studentTypes);
    if (selected.has(type)) selected.delete(type);
    else selected.add(type);
    this.form.studentTypes = this.types.filter(item => selected.has(item));
  }

  save() {
    if (!this.form || this.saving) return;
    if (!this.form.name.trim()) {
      this.error = 'Menu name is required.';
      return;
    }
    let queryParams = {};
    try {
      queryParams = this.queryParamsText.trim() ? JSON.parse(this.queryParamsText) : {};
      if (!queryParams || typeof queryParams !== 'object' || Array.isArray(queryParams)) {
        throw new Error('Query params must be a JSON object.');
      }
    } catch {
      this.error = 'Query params must be valid JSON, for example {"paper":"Essay"}.';
      return;
    }
    this.saving = true;
    this.error = '';
    const payload = { ...this.form, queryParams };
    const request = this.form._id
      ? this.http.put(`${environment.apiUrl}/student-menus/${this.form._id}`, payload)
      : this.http.post(`${environment.apiUrl}/student-menus`, payload);
    request.subscribe({
      next: () => {
        this.form = null;
        this.saving = false;
        this.message = 'Student menu saved.';
        this.load();
      },
      error: err => {
        this.saving = false;
        this.error = err.error?.message || 'Unable to save menu.';
      }
    });
  }

  remove(menu: StudentMenuRow) {
    if (!menu._id || !confirm(`Delete "${menu.name}" and its child menus?`)) return;
    this.http.delete(`${environment.apiUrl}/student-menus/${menu._id}`).subscribe({
      next: () => {
        this.message = 'Menu deleted.';
        this.load();
      },
      error: err => { this.error = err.error?.message || 'Unable to delete menu.'; }
    });
  }

  resetDefaults() {
    if (!confirm('Replace all student menus with the default list? Custom menus will be removed.')) return;
    this.http.post(`${environment.apiUrl}/student-menus/reset`, {}).subscribe({
      next: () => {
        this.form = null;
        this.message = 'Student menus restored to defaults.';
        this.load();
      },
      error: err => { this.error = err.error?.message || 'Unable to restore defaults.'; }
    });
  }
}
