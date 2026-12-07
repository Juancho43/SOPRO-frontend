import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  BiometricHistoryResponse,
  BodyProgressStatus,
  BiometricLog,
  BiometricProfile,
  BiometricUpdateResponse,
  CompleteSessionResponse,
  RoutinesListResponse,
  SessionsListResponse,
  StartSessionDto,
  UpdateSessionDto,
  UpsertBiometricDto,
  UpsertRoutineDto,
  WorkoutRoutine,
  WorkoutSession,
} from './gym.model';

@Injectable({
  providedIn: 'root',
})
export class GymHttp {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/v1/gym`;

  // --- HU 5.1: Perfil Biométrico ---
  getBiometrics(): Observable<BiometricProfile> {
    return this.http.get<BiometricProfile>(`${this.baseUrl}/profile/biometrics`);
  }

  updateBiometrics(dto: UpsertBiometricDto): Observable<BiometricUpdateResponse> {
    return this.http.put<BiometricUpdateResponse>(`${this.baseUrl}/profile/biometrics`, dto);
  }

  getBiometricsHistory(limit = 20): Observable<BiometricLog[]> {
    return this.http
      .get<BiometricHistoryResponse>(`${this.baseUrl}/profile/biometrics/history?limit=${limit}`)
      .pipe(map((res) => res?.history ?? []));
  }

  // --- HU 5.2: Rutinas de 2 Meses por Días ---
  listRoutines(): Observable<WorkoutRoutine[]> {
    return this.http
      .get<RoutinesListResponse>(`${this.baseUrl}/routines`)
      .pipe(map((res) => res?.routines ?? []));
  }

  getRoutine(id: string): Observable<WorkoutRoutine> {
    return this.http.get<WorkoutRoutine>(`${this.baseUrl}/routines/${id}`);
  }

  createRoutine(dto: UpsertRoutineDto): Observable<WorkoutRoutine> {
    return this.http.post<WorkoutRoutine>(`${this.baseUrl}/routines`, dto);
  }

  updateRoutine(id: string, dto: UpsertRoutineDto): Observable<WorkoutRoutine> {
    return this.http.put<WorkoutRoutine>(`${this.baseUrl}/routines/${id}`, dto);
  }

  activateRoutine(id: string): Observable<WorkoutRoutine> {
    return this.http.patch<WorkoutRoutine>(`${this.baseUrl}/routines/${id}/activate`, {});
  }

  deleteRoutine(id: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.baseUrl}/routines/${id}`)
      .pipe(map(() => undefined));
  }

  // --- HU 5.3: Sesiones de Entrenamiento ---
  listSessions(limit = 20): Observable<WorkoutSession[]> {
    return this.http
      .get<SessionsListResponse>(`${this.baseUrl}/sessions?limit=${limit}`)
      .pipe(map((res) => res?.sessions ?? []));
  }

  startSession(dto: StartSessionDto): Observable<WorkoutSession> {
    return this.http.post<WorkoutSession>(`${this.baseUrl}/sessions`, dto);
  }

  saveSessionDraft(id: string, dto: UpdateSessionDto): Observable<WorkoutSession> {
    return this.http.put<WorkoutSession>(`${this.baseUrl}/sessions/${id}`, dto);
  }

  completeSession(id: string, dto: UpdateSessionDto): Observable<CompleteSessionResponse> {
    return this.http.post<CompleteSessionResponse>(`${this.baseUrl}/sessions/${id}/complete`, dto);
  }

  discardSession(id: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.baseUrl}/sessions/${id}`)
      .pipe(map(() => undefined));
  }

  // --- HU 5.4: Progreso Muscular ---
  getMusclesStatus(): Observable<BodyProgressStatus> {
    return this.http.get<BodyProgressStatus>(`${this.baseUrl}/muscles/status`);
  }

  listCompletedSessions(limit = 100): Observable<WorkoutSession[]> {
    return this.http
      .get<SessionsListResponse>(`${this.baseUrl}/sessions?status=COMPLETED&limit=${limit}`)
      .pipe(map((res) => res?.sessions ?? []));
  }
}
