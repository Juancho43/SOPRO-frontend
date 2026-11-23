import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { MonthSelectorComponent } from '../../finance/month-selector/month-selector.component';
import { MonthlyGoalsComponent } from '../../finance/monthly-goals/monthly-goals.component';
import { CalendarInput } from '../calendar-input/calendar-input';
import { RitualHttp } from '../logic/ritual-http';
import { RitualAccordion } from '../ritual-accordion/ritual-accordion';

@Component({
  selector: 'app-calendar',
  imports: [CalendarInput, RitualAccordion, MonthSelectorComponent, MonthlyGoalsComponent],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class CalendarComponent {
  private service = inject(RitualHttp);
  private financeHelper = inject(FinanceHelper);

  // Inicializamos con la fecha de hoy en formato YYYY-MM-DD
  public selectedDate = signal<string>(this.getTodayISO());

  private getRitualByDateResource = rxResource({
    params: () => this.selectedDate(),
    stream: ({ params }) => this.service.getRitualByDate(params),
  });

  public isLoading = computed<boolean>(() => this.getRitualByDateResource.isLoading());

  public getRitualByDate = computed(() =>
    this.getRitualByDateResource.isLoading() || this.getRitualByDateResource.error()
      ? null
      : this.getRitualByDateResource.value()
  );

  public historicalRitual = computed(() => this.getRitualByDate());

  // Estado compartido del período mensual para las Metas del Mes (HU 4.1)
  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly isCurrentMonth = this.financeHelper.isCurrentMonth;

  constructor() {
    // Sincroniza el mes de las Metas Mensuales cuando el usuario elige otra fecha en el calendario
    effect(() => {
      const dateStr = this.selectedDate();
      const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(dateStr);
      if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]);
        if (year >= 2000 && month >= 1 && month <= 12) {
          this.financeHelper.setPeriod(year, month);
        }
      }
    });
  }

  private getTodayISO(): string {
    const today = new Date();
    // Ajuste de zona horaria local para evitar que devuelva el día anterior por UTC
    const offset = today.getTimezoneOffset() * 60000;
    return new Date(today.getTime() - offset).toISOString().split('T')[0];
  }

  protected onPreviousMonth(): void {
    this.financeHelper.previousMonth();
  }

  protected onNextMonth(): void {
    this.financeHelper.nextMonth();
  }

  protected onResetToday(): void {
    this.financeHelper.goToCurrentMonth();
  }
}
