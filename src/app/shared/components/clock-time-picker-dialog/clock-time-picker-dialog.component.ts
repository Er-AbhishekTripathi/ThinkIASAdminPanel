import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe } from '../../i18n/translate.pipe';

export interface ClockTimePickerDialogData {
  time: string;
}

interface ClockDialMarker {
  value: number;
  label: string;
  left: number;
  top: number;
}

@Component({
  selector: 'app-clock-time-picker-dialog',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatDialogModule, TranslatePipe],
  templateUrl: './clock-time-picker-dialog.component.html',
  styleUrl: './clock-time-picker-dialog.component.css'
})
export class ClockTimePickerDialogComponent {
  readonly data = inject<ClockTimePickerDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<ClockTimePickerDialogComponent, string>);

  activeView: 'hour' | 'minute' = 'hour';
  hour = 9;
  minute = 0;
  period: 'AM' | 'PM' = 'AM';

  constructor() {
    this.setTime(this.data.time);
  }

  get dialMarkers(): ClockDialMarker[] {
    return Array.from({ length: 12 }, (_, index) => {
      const value = this.activeView === 'hour'
        ? (index === 0 ? 12 : index)
        : index * 5;
      const position = this.activeView === 'hour' ? value % 12 : value / 5;
      const angle = position * Math.PI / 6;

      return {
        value,
        label: this.activeView === 'hour' ? String(value) : String(value).padStart(2, '0'),
        left: 50 + 39 * Math.sin(angle),
        top: 50 - 39 * Math.cos(angle)
      };
    });
  }

  get handAngle(): number {
    return this.activeView === 'hour' ? (this.hour % 12) * 30 : this.minute * 6;
  }

  isMarkerSelected(value: number): boolean {
    if (this.activeView === 'hour') return value === this.hour;
    return value === (Math.round(this.minute / 5) % 12) * 5;
  }

  selectDialValue(value: number, event: MouseEvent): void {
    event.stopPropagation();
    if (this.activeView === 'hour') {
      this.hour = value;
      this.activeView = 'minute';
      return;
    }

    this.minute = value;
  }

  selectDialPosition(event: MouseEvent): void {
    if (!(event.currentTarget instanceof HTMLElement)) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    if (Math.hypot(x, y) < bounds.width * 0.18) return;

    const fraction = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;

    if (this.activeView === 'hour') {
      const selectedHour = Math.round(fraction * 12) % 12;
      this.hour = selectedHour || 12;
      this.activeView = 'minute';
      return;
    }

    this.minute = Math.round(fraction * 60) % 60;
  }

  adjustDialValue(event: KeyboardEvent): void {
    const increment = event.key === 'ArrowUp' || event.key === 'ArrowRight'
      ? 1
      : event.key === 'ArrowDown' || event.key === 'ArrowLeft'
        ? -1
        : 0;
    if (!increment) return;

    event.preventDefault();
    if (this.activeView === 'hour') {
      this.hour = (this.hour - 1 + increment + 12) % 12 + 1;
      return;
    }

    this.minute = (this.minute + increment + 60) % 60;
  }

  save(): void {
    const hour24 = (this.hour % 12) + (this.period === 'PM' ? 12 : 0);
    this.dialogRef.close(`${String(hour24).padStart(2, '0')}:${String(this.minute).padStart(2, '0')}`);
  }

  cancel(): void {
    this.dialogRef.close();
  }

  private setTime(time: string): void {
    const match = /^(\d{1,2}):(\d{2})/.exec(time || '');
    if (!match) return;

    const hour24 = Number(match[1]);
    const minute = Number(match[2]);
    if (hour24 > 23 || minute > 59) return;

    this.hour = hour24 % 12 || 12;
    this.minute = minute;
    this.period = hour24 >= 12 ? 'PM' : 'AM';
  }
}
