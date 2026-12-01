import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { FocusmateSession } from './focumateSession';

@Injectable({
  providedIn: 'root',
})
export class FocusmateHTTP {
  private http = inject(HttpClient);

  futureSessions() {
    return this.http.get<FocusmateSession[]>(`${environment.apiUrl}/focusmate/sessions/future`);
  }
}
