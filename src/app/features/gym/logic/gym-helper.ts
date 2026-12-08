import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, tap } from 'rxjs';
import { GymHttp } from './gym-http';
import {
  BiometricLog,
  BiometricProfile,
  BiometricUpdateResponse,
  BodyProgressStatus,
  LevelUpEvent,
  CompleteSessionResponse,
  StartSessionDto,
  UpdateSessionDto,
  UpsertBiometricDto,
  UpsertRoutineDto,
  WorkoutRoutine,
  WorkoutSession,
} from './gym.model';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    const backendError = (err.error as { error?: string } | null)?.error;
    if (backendError) return backendError;
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor de entrenamiento.';
    }
  }
  return fallback;
}

@Injectable({
  providedIn: 'root',
})
export class GymHelper {
  private readonly http = inject(GymHttp);

  private readonly biometricsTick = signal<number>(0);
  private readonly routinesTick = signal<number>(0);
  private readonly sessionsTick = signal<number>(0);

  // --- Recursos HU 5.1 ---
  private readonly biometricsResource = rxResource<BiometricProfile, number>({
    params: () => this.biometricsTick(),
    stream: () => this.http.getBiometrics(),
  });

  private readonly historyResource = rxResource<BiometricLog[], number>({
    params: () => this.biometricsTick(),
    stream: () => this.http.getBiometricsHistory(20),
  });

  // --- Recursos HU 5.2 ---
  private readonly routinesResource = rxResource<WorkoutRoutine[], number>({
    params: () => this.routinesTick(),
    stream: () => this.http.listRoutines(),
  });

  // --- Recursos HU 5.3 ---
  private readonly sessionsResource = rxResource<WorkoutSession[], number>({
    params: () => this.sessionsTick(),
    stream: () => this.http.listSessions(25),
  });

  // --- Recursos HU 5.4 (Progreso + Historial completo) ---
  private readonly musclesResource = rxResource<BodyProgressStatus, number>({
    params: () => this.sessionsTick(),
    stream: () => this.http.getMusclesStatus(),
  });

  private readonly historyAllResource = rxResource<WorkoutSession[], number>({
    params: () => this.sessionsTick(),
    stream: () => this.http.listCompletedSessions(100),
  });

  public readonly bodyProgress = computed<BodyProgressStatus | null>(() =>
    this.musclesResource.error() ? null : (this.musclesResource.value() ?? null)
  );

  public readonly trainingHistory = computed<WorkoutSession[]>(() =>
    this.historyAllResource.error() ? [] : (this.historyAllResource.value() ?? [])
  );

  public readonly isLoadingHistoryAll = computed<boolean>(() => this.historyAllResource.isLoading());

  /** Cola de celebraciones de subida de nivel pendientes de mostrar. */
  public readonly pendingLevelUps = signal<LevelUpEvent[]>([]);

  public dismissLevelUps(): void {
    this.pendingLevelUps.set([]);
  }

  // --- Señales HU 5.1 ---
  public readonly biometricProfile = computed<BiometricProfile | null>(() =>
    this.biometricsResource.isLoading() || this.biometricsResource.error()
      ? null
      : (this.biometricsResource.value() ?? null)
  );

  public readonly isBiometricsConfigured = computed<boolean>(
    () => Boolean(this.biometricProfile()?.configured)
  );

  public readonly currentMb = computed<number>(
    () => this.biometricProfile()?.currentMb ?? 1.0
  );

  public readonly biometricHistory = computed<BiometricLog[]>(() =>
    this.historyResource.isLoading() || this.historyResource.error()
      ? []
      : (this.historyResource.value() ?? [])
  );

  public readonly isLoadingBiometrics = computed<boolean>(
    () => this.biometricsResource.isLoading()
  );

  public readonly isLoadingHistory = computed<boolean>(
    () => this.historyResource.isLoading()
  );

  public readonly biometricsError = computed<string | null>(() => {
    const err = this.biometricsResource.error();
    return err ? extractErrorMessage(err, 'No se pudo cargar el perfil biométrico.') : null;
  });

  // --- Señales HU 5.2 ---
  public readonly routines = computed<WorkoutRoutine[]>(() =>
    this.routinesResource.isLoading() || this.routinesResource.error()
      ? []
      : (this.routinesResource.value() ?? [])
  );

  public readonly activeRoutine = computed<WorkoutRoutine | null>(() => {
    const list = this.routines();
    return list.find((r) => r.isActive) ?? list[0] ?? null;
  });

  public readonly isLoadingRoutines = computed<boolean>(
    () => this.routinesResource.isLoading()
  );

  public readonly routinesError = computed<string | null>(() => {
    const err = this.routinesResource.error();
    return err ? extractErrorMessage(err, 'No se pudieron cargar las rutinas.') : null;
  });

  // --- Señales HU 5.3 ---
  public readonly sessions = computed<WorkoutSession[]>(() =>
    this.sessionsResource.isLoading() || this.sessionsResource.error()
      ? []
      : (this.sessionsResource.value() ?? [])
  );

  public readonly inProgressSession = computed<WorkoutSession | null>(
    () => this.sessions().find((s) => s.status === 'IN_PROGRESS') ?? null
  );

  public readonly completedSessions = computed<WorkoutSession[]>(() =>
    this.sessions().filter((s) => s.status === 'COMPLETED')
  );

  public readonly isLoadingSessions = computed<boolean>(
    () => this.sessionsResource.isLoading()
  );

  // --- Acciones HU 5.1 ---
  public reloadBiometrics(): void {
    this.biometricsTick.update((n) => n + 1);
  }

  public updateBiometrics(dto: UpsertBiometricDto): Observable<BiometricUpdateResponse> {
    return this.http.updateBiometrics(dto).pipe(tap(() => this.reloadBiometrics()));
  }

  // --- Acciones HU 5.2 ---
  public reloadRoutines(): void {
    this.routinesTick.update((n) => n + 1);
  }

  public createRoutine(dto: UpsertRoutineDto): Observable<WorkoutRoutine> {
    return this.http.createRoutine(dto).pipe(tap(() => this.reloadRoutines()));
  }

  public updateRoutine(id: string, dto: UpsertRoutineDto): Observable<WorkoutRoutine> {
    return this.http.updateRoutine(id, dto).pipe(tap(() => this.reloadRoutines()));
  }

  public activateRoutine(id: string): Observable<WorkoutRoutine> {
    return this.http.activateRoutine(id).pipe(tap(() => this.reloadRoutines()));
  }

  public deleteRoutine(id: string): Observable<void> {
    return this.http.deleteRoutine(id).pipe(tap(() => this.reloadRoutines()));
  }

  // --- Acciones HU 5.3 ---
  public reloadSessions(): void {
    this.sessionsTick.update((n) => n + 1);
  }

  public startSession(dto: StartSessionDto): Observable<WorkoutSession> {
    return this.http.startSession(dto).pipe(tap(() => this.reloadSessions()));
  }

  public saveSessionDraft(id: string, dto: UpdateSessionDto): Observable<WorkoutSession> {
    return this.http.saveSessionDraft(id, dto).pipe(tap(() => this.reloadSessions()));
  }

  public completeSession(id: string, dto: UpdateSessionDto): Observable<CompleteSessionResponse> {
    return this.http.completeSession(id, dto).pipe(
      tap((res) => {
        const events = res.xpSummary?.levelUpEvents ?? [];
        if (events.length > 0) this.pendingLevelUps.set(events);
        this.reloadSessions();
      })
    );
  }

  public discardSession(id: string): Observable<void> {
    return this.http.discardSession(id).pipe(tap(() => this.reloadSessions()));
  }
}
