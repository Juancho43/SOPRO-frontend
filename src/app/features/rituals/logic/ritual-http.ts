import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { AuthHelper } from '../../login/logic/auth-helper';
import { DailyRitual } from './DailyRitual';
import { HabitStreak } from '../../streak/logic/HabitStreak';

@Injectable({
  providedIn: 'root',
})
export class RitualHttp {
  private http = inject(HttpClient);
  private helper = inject(AuthHelper);

  saveRitual(ritual: DailyRitual) {
    const id = this.helper.getUserId();
    return this.http.post(`${environment.apiUrl}/rituals`, {
      ...ritual,
      user_id: id || '',
    });
  }

  todayRitual() {
    return this.http.get<boolean>(`${environment.apiUrl}/rituals/today`);
  }

  getRitualStreak() {
    return this.http.get<HabitStreak>(`${environment.apiUrl}/streaks/habit/Ritual Diario`);
  }

  getRitualByDate(date: string) {
    return this.http.get<DailyRitual>(`${environment.apiUrl}/rituals/${date}`);
  }
}
