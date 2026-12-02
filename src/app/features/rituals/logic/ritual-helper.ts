import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { getLocalDateString } from '../../../core/logic/date-utils';
import { RitualHttp } from './ritual-http';

@Injectable({
  providedIn: 'root',
})
export class RitualHelper {
  private service = inject(RitualHttp);
  private todaysResource = rxResource({
    stream: () => this.service.todayRitual(),
  });
  private ritualStreakResource = rxResource({
    stream: () => this.service.getRitualStreak(),
  });
  protected today = signal(getLocalDateString());
  private getRitualByDateResource = rxResource({
    params: () => this.today(),
    stream: ({ params }) => this.service.getRitualByDate(params),
  });

  public ritualStreak = computed(() =>
    this.ritualStreakResource.isLoading() || this.ritualStreakResource.error()
      ? null
      : this.ritualStreakResource.value()
  );

  /**
   * Devuelve null mientras carga o hay error, true si hoy ya se completó el ritual, false si aún falta.
   */
  public todaysRitualStatus = computed<boolean | null>(() => {
    if (this.todaysResource.isLoading() || this.todaysResource.error()) {
      return null;
    }
    const val = this.todaysResource.value();
    return typeof val === 'boolean' ? val : null;
  });

  public showTodaysRitual = computed(() => this.todaysRitualStatus() === true);

  public getRitualByDate = computed(() =>
    this.getRitualByDateResource.isLoading() || this.getRitualByDateResource.error()
      ? null
      : this.getRitualByDateResource.value()
  );

  onNewRitualSubmmited() {
    this.today.set(getLocalDateString());
    this.todaysResource.reload();
    this.getRitualByDateResource.reload();
    this.ritualStreakResource.reload();
  }

  refreshStreak() {
    this.ritualStreakResource.reload();
  }
}
