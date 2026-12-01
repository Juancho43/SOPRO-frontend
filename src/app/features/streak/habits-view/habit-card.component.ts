import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HabitWithStreak } from '../logic/Habit';

export interface DayStatus {
  dayLabel: string;
  dateStr: string;
  isCompleted: boolean;
  isRestDay: boolean;
}

@Component({
  selector: 'app-habit-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="habit-card" (click)="onCardClick()">
      <div class="card-header">
        <div class="title-container">
          <h3 class="habit-title">{{ habit().name }}</h3>
          @if (habit().domainName || habit().domain_name) {
            <span 
              class="domain-pill"
              [style.borderColor]="habit().domainColor || habit().domain_color || 'var(--md-sys-color-primary)'"
              [style.color]="habit().domainColor || habit().domain_color || 'var(--md-sys-color-primary)'">
              {{ habit().domainName || habit().domain_name }}
            </span>
          }
          <span class="freq-pill">
            {{ frequencyLabel() }}
          </span>
          @if (isWeekendRestDay()) {
            <span class="rest-pill" title="Día de descanso programado">
              Descanso 💤
            </span>
          }
        </div>
        <div class="header-right">
          <div class="streak-badge">
            <span class="material-symbols-outlined fire-icon">local_fire_department</span>
            <span class="streak-count">{{ streakValue() }}</span>
          </div>
          <button 
            type="button" 
            class="edit-btn" 
            title="Editar o eliminar hábito"
            (click)="onEditClick($event)">
            <span class="material-symbols-outlined edit-icon">edit</span>
          </button>
        </div>
      </div>

      <div class="card-body">
        <div class="heatmap-container">
          <div class="heatmap-labels">
            <span *ngFor="let day of weekLabels">{{ day }}</span>
          </div>
          <div class="heatmap-grid">
            <div 
              *ngFor="let cell of recentDays()" 
              class="heatmap-cell" 
              [class.completed]="cell.isCompleted"
              [class.rest-day]="cell.isRestDay"
              [title]="cell.dateStr + (cell.isCompleted ? ' (Completado)' : (cell.isRestDay ? ' (Descanso programado)' : ' (Pendiente)'))">
            </div>
          </div>
        </div>

        <button 
          class="check-btn" 
          [class.completed]="isCompletedToday()" 
          [class.rest-btn]="isWeekendRestDay() && !isCompletedToday()"
          [disabled]="loading()"
          [title]="isCompletedToday() ? 'Clic para deshacer check-in de hoy' : 'Marcar hábito como completado hoy'"
          (click)="onToggle($event)">
          <span class="material-symbols-outlined check-icon">
            {{ isCompletedToday() ? 'check' : (isWeekendRestDay() ? 'bedtime' : 'add_task') }}
          </span>
          <span>
            {{ isCompletedToday() ? 'Completado' : (isWeekendRestDay() ? 'Completar (Extra)' : 'Completar') }}
          </span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .habit-card {
      background: var(--md-sys-color-surface-container-low);
      border-radius: 16px;
      padding: 16px;
      margin-bottom: 16px;
      border: 1px solid var(--md-sys-color-outline-variant);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
      display: flex;
      flex-direction: column;
      gap: 14px;
      cursor: pointer;
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .habit-card:hover {
      border-color: var(--md-sys-color-primary);
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .title-container {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .habit-title {
      font-size: 1.1rem;
      font-weight: 600;
      color: var(--md-sys-color-on-surface);
      margin: 0;
    }

    .domain-pill {
      font-size: 0.7rem;
      padding: 2px 8px;
      border-radius: 12px;
      border: 1px solid;
      background: var(--md-sys-color-surface-container);
      font-weight: 600;
      letter-spacing: 0.3px;
    }

    .freq-pill {
      font-size: 0.7rem;
      padding: 2px 8px;
      border-radius: 12px;
      background: var(--md-sys-color-secondary-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      color: var(--md-sys-color-on-secondary-container);
      font-weight: 600;
      letter-spacing: 0.3px;
    }

    .rest-pill {
      font-size: 0.7rem;
      padding: 2px 8px;
      border-radius: 12px;
      background: var(--md-sys-color-surface-container-high);
      border: 1px solid var(--md-sys-color-outline-variant);
      color: var(--md-sys-color-on-surface-variant);
      font-weight: 500;
      letter-spacing: 0.3px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .streak-badge {
      display: flex;
      align-items: center;
      gap: 4px;
      font-weight: 700;
      font-size: 1.15rem;
      color: #f57c00;
    }

    .fire-icon {
      font-size: 20px;
    }

    .edit-btn {
      background: transparent;
      border: none;
      color: var(--md-sys-color-on-surface-variant);
      cursor: pointer;
      border-radius: 50%;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }

    .edit-btn:hover {
      background: var(--md-sys-color-surface-container-highest);
      color: var(--md-sys-color-on-surface);
    }

    .edit-icon {
      font-size: 18px;
    }

    .card-body {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .heatmap-container {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .heatmap-labels {
      display: grid;
      grid-template-columns: repeat(7, 18px);
      gap: 4px;
      font-size: 0.65rem;
      color: var(--md-sys-color-on-surface-variant);
      text-align: center;
      font-weight: 600;
    }

    .heatmap-grid {
      display: grid;
      grid-template-columns: repeat(7, 18px);
      grid-template-rows: repeat(2, 18px);
      gap: 4px;
    }

    .heatmap-cell {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      background: var(--md-sys-color-surface-container-highest);
      transition: all 0.2s ease;
    }

    .heatmap-cell.completed {
      background: #ff9800;
      box-shadow: 0 0 6px rgba(255, 152, 0, 0.4);
    }

    .heatmap-cell.rest-day {
      background: var(--md-sys-color-surface-container);
      border: 1px dashed var(--md-sys-color-outline-variant);
      opacity: 0.7;
    }

    .check-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 10px 18px;
      border-radius: 24px;
      border: 1px solid var(--md-sys-color-primary);
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .check-btn:hover:not(:disabled) {
      background: var(--md-sys-color-primary);
      border-color: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      transform: translateY(-1px);
    }

    .check-btn.completed {
      background: var(--md-sys-color-primary);
      border-color: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.16);
      cursor: pointer;
    }

    .check-btn.completed:hover:not(:disabled) {
      opacity: 0.9;
    }

    .check-btn.rest-btn {
      border-color: var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface-variant);
    }

    .check-icon {
      font-size: 16px;
    }
  `]
})
export class HabitCardComponent {
  habit = input.required<HabitWithStreak>();
  historyDates = input<string[]>([]);
  loading = input<boolean>(false);
  checkIn = output<string>();
  undoCheckIn = output<string>();
  edit = output<HabitWithStreak>();

  readonly weekLabels = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

  frequencyLabel = computed(() => {
    const f = this.habit().frequency;
    if (f === 'weekdays') return 'Lun - Vie (5d)';
    if (f === 'weekly') {
      const target = this.habit().weeklyTarget || this.habit().weekly_target || 3;
      return `${target}x/sem`;
    }
    return 'Diario';
  });

  isWeekendRestDay = computed(() => {
    if (this.habit().frequency !== 'weekdays') return false;
    const today = new Date().getDay(); // 0 is Sunday, 6 is Saturday
    return today === 0 || today === 6;
  });

  streakValue = computed(() => {
    const val = this.habit().currentStreak ?? this.habit().current_streak ?? 0;
    return Number.isNaN(val) ? 0 : Number(val);
  });

  isCompletedToday = computed(() => {
    return Boolean(this.habit().completedToday || this.habit().completed_today);
  });

  // Genera los 14 días (semana anterior + semana actual) alineados de Domingo a Sábado (7x2)
  recentDays = computed<DayStatus[]>(() => {
    const datesSet = new Set(this.historyDates());
    const days: DayStatus[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yearToday = today.getFullYear();
    const monthToday = String(today.getMonth() + 1).padStart(2, '0');
    const dayToday = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yearToday}-${monthToday}-${dayToday}`;

    const isWeekdays = this.habit().frequency === 'weekdays';

    // Obtener el domingo de la semana actual (0 es Domingo)
    const currentSunday = new Date(today);
    currentSunday.setDate(today.getDate() - today.getDay());

    // Obtener el domingo de la semana anterior (7 días antes)
    const startSunday = new Date(currentSunday);
    startSunday.setDate(currentSunday.getDate() - 7);

    // 14 días: semana pasada (Col 0..6) y semana actual (Col 0..6)
    for (let i = 0; i < 14; i++) {
      const d = new Date(startSunday);
      d.setDate(startSunday.getDate() + i);

      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dayNum = String(d.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${dayNum}`;

      const dayIdx = d.getDay(); // 0 Dom, 1 Lun, ..., 6 Sáb
      const label = this.weekLabels[dayIdx];
      const isWeekend = dayIdx === 0 || dayIdx === 6;

      const isToday = dateStr === todayStr;
      const isFuture = d > today;

      const isCompleted = datesSet.has(dateStr) || (isToday && this.isCompletedToday());
      const isRestDay = isWeekdays && isWeekend && !isCompleted;

      days.push({
        dayLabel: label,
        dateStr,
        isCompleted: !isFuture && isCompleted,
        isRestDay,
      });
    }

    return days;
  });

  onCardClick() {
    this.edit.emit(this.habit());
  }

  onEditClick(event: MouseEvent) {
    event.stopPropagation();
    this.edit.emit(this.habit());
  }

  onToggle(event: MouseEvent) {
    event.stopPropagation();
    if (this.loading()) return;
    if (this.isCompletedToday()) {
      this.undoCheckIn.emit(this.habit().id);
    } else {
      this.checkIn.emit(this.habit().id);
    }
  }
}
