import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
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
    return this.http
      .get<Record<string, unknown>>(`${environment.apiUrl}/streaks/habit/Ritual Diario`)
      .pipe(
        map((raw): HabitStreak => ({
          ID: String(raw?.['id'] ?? raw?.['ID'] ?? ''),
          UserID: String(raw?.['user_id'] ?? raw?.['UserID'] ?? ''),
          HabitName: String(raw?.['habit_name'] ?? raw?.['HabitName'] ?? 'Ritual Diario'),
          Frequency: String(raw?.['frequency'] ?? raw?.['Frequency'] ?? 'daily'),
          CurrentStreak: Number(raw?.['current_streak'] ?? raw?.['CurrentStreak'] ?? 0),
          MaxStreak: Number(raw?.['max_streak'] ?? raw?.['MaxStreak'] ?? 0),
          CreatedAt: String(raw?.['created_at'] ?? raw?.['CreatedAt'] ?? ''),
          UpdatedAt: String(raw?.['updated_at'] ?? raw?.['UpdatedAt'] ?? ''),
        }))
      );
  }

  getRitualByDate(date: string) {
    return this.http.get<DailyRitual>(`${environment.apiUrl}/rituals/${date}`);
  }
}
