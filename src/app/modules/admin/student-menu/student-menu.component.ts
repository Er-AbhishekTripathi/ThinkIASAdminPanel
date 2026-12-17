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
  readonly types = [
    { id: 'fresh', label: 'Fresh' },
    { id: 'pre', label: 'Prelims' },
    { id: 'mains', label: 'Mains' },
    { id: 'combo', label: 'Combo' }
  ];
  readonly pages = [
    { value: '', label: 'Folder only (opens sub-menus)' },
    { value: '/dashboard', label: 'Dashboard' },
    { value: '/demo-tests', label: 'Demo Test' },
    { value: '/prelims-tests', label: 'Prelims Tests' },
    { value: '/prelims-results', label: 'Prelims Results' },
    { value: '/pre-materials', label: 'Prelims Resources' },
    { value: '/pre-session', label: 'Prelims Mentorship' },
    { value: '/prelims-test-series', label: 'Prelims Test Series' },
    { value: '/mains-tests', label: 'Mains Test' },
    { value: '/student-answer-writing', label: 'Daily Answer Writing' },
    { value: '/mains-results', label: 'Answer Evaluation' },
    { value: '/mains-materials', label: 'Mains Study Materials' },
    { value: '/mains-session', label: 'Mains Mentorship' },
    { value: '/mains-test-series', label: 'Mains Test Series' },
    { value: '/live-test', label: 'Live Test' },
    { value: '/view/current', label: 'Daily Current Affairs' },
    { value: '/support-tickets', label: 'Support Tickets' }
  ];
  readonly paperOptions = [
    { value: '', label: 'None' },
    { value: 'Essay', label: 'Essay' },
    { value: 'Paper A (Indian Language)', label: 'Paper A (Indian Language)' },
    { value: 'Paper B (English)', label: 'Paper B (English)' }
  ];
  menus: StudentMenuRow[] = [];
  form: StudentMenuRow | null = null;
  paperFilter = '';
  optionalSubject = '';
  error = '';
  message = '';
  saving = false;
  moving = false;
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

  pageLabel(path: string): string {
    return this.pages.find(page => page.value === path)?.label || path || 'Folder';
  }

  hasCustomPath(): boolean {
    const path = this.form?.path || '';
    return !!path && !this.pages.some(page => page.value === path);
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
      sortOrder: this.nextOrder(menu?.parentKey || ''),
      visible: true,
      queryParams: {},
      expandKind: '',
      ...menu,
      studentTypes: [...(menu?.studentTypes || this.types.map(type => type.id))]
    };
    this.paperFilter = this.form.queryParams?.['paper'] || '';
    this.optionalSubject = this.form.queryParams?.['optionalSubject'] || '';
  }

  nextOrder(parentKey: string): number {
    const siblings = this.menus.filter(menu => (menu.parentKey || '') === (parentKey || ''));
    return siblings.reduce((max, menu) => Math.max(max, Number(menu.sortOrder) || 0), 0) + 10;
  }

  toggleType(type: string) {
    if (!this.form) return;
    const selected = new Set(this.form.studentTypes);
    if (selected.has(type)) selected.delete(type);
    else selected.add(type);
    this.form.studentTypes = this.types.map(item => item.id).filter(id => selected.has(id));
  }

  save() {
    if (!this.form || this.saving) return;
    if (!this.form.name.trim()) {
      this.error = 'Menu name is required.';
      return;
    }
    this.saving = true;
    this.error = '';
    const queryParams: Record<string, string> = {};
    if (this.paperFilter) queryParams['paper'] = this.paperFilter;
    if (this.optionalSubject.trim()) queryParams['optionalSubject'] = this.optionalSubject.trim();
    const payload = { ...this.form, queryParams };
    const request = this.form._id
      ? this.http.put(`${environment.apiUrl}/student-menus/${this.form._id}`, payload)
      : this.http.post(`${environment.apiUrl}/student-menus`, payload);
    request.subscribe({
      next: () => {
        this.form = null;
        this.saving = false;
        this.message = 'Menu saved. Student panel will show this after refresh / login.';
        this.load();
      },
      error: err => {
        this.saving = false;
        this.error = err.error?.message || 'Unable to save menu.';
      }
    });
  }

  siblings(menu: StudentMenuRow): StudentMenuRow[] {
    return this.menus
      .filter(item => (item.parentKey || '') === (menu.parentKey || ''))
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name));
  }

  canMove(menu: StudentMenuRow, direction: -1 | 1): boolean {
    const list = this.siblings(menu);
    const index = list.findIndex(item => item._id === menu._id);
    return index + direction >= 0 && index + direction < list.length;
  }

  move(menu: StudentMenuRow, direction: -1 | 1) {
    if (this.moving || !this.canMove(menu, direction)) return;
    const list = [...this.siblings(menu)];
    const index = list.findIndex(item => item._id === menu._id);
    const swap = index + direction;
    [list[index], list[swap]] = [list[swap], list[index]];
    const items = list.map((item, order) => ({ id: item._id, sortOrder: (order + 1) * 10 }));
    this.moving = true;
    this.error = '';
    this.http.put<{ success: boolean; data: StudentMenuRow[] }>(`${environment.apiUrl}/student-menus/reorder`, { items }).subscribe({
      next: response => {
        this.menus = response.data || [];
        this.moving = false;
        this.message = 'Menu order saved. Same order will show on student panel.';
      },
      error: err => {
        this.moving = false;
        this.error = err.error?.message || 'Unable to change menu order.';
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
