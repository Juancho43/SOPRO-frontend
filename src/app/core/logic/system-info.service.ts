import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, firstValueFrom, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LocalUserProfile {
  uid: string;
  name: string;
  email: string;
}

export interface SystemInfoResponse {
  version: string;
  app_mode: string;
  db_path: string;
  db_size_bytes: number;
  backup_dir: string;
  last_backup_file: string;
  last_backup_at: string | null;
  focusmate_configured: boolean;
  timezone: string;
  local_user: LocalUserProfile | null;
}

export interface BackupResponse {
  path: string;
  filename: string;
  size_bytes: number;
  created_at: string;
}

@Injectable({
  providedIn: 'root',
})
export class SystemInfoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/system`;

  public readonly info = signal<SystemInfoResponse | null>(null);
  public readonly isLoading = signal(false);
  public readonly isBackingUp = signal(false);
  public readonly lastBackupMessage = signal<string | null>(null);
  public readonly backupError = signal<string | null>(null);

  public async loadInfo(): Promise<SystemInfoResponse | null> {
    this.isLoading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.get<SystemInfoResponse>(`${this.baseUrl}/info`).pipe(catchError(() => of(null)))
      );
      this.info.set(res);
      return res;
    } finally {
      this.isLoading.set(false);
    }
  }

  public triggerBackup() {
    this.isBackingUp.set(true);
    this.lastBackupMessage.set(null);
    this.backupError.set(null);

    return this.http.post<BackupResponse>(`${this.baseUrl}/backup`, {}).pipe(
      tap({
        next: (res) => {
          this.isBackingUp.set(false);
          this.lastBackupMessage.set(`Respaldo creado: ${res.filename}`);
          void this.loadInfo();
        },
        error: () => {
          this.isBackingUp.set(false);
          this.backupError.set('No se pudo crear el respaldo SQLite.');
        },
      })
    );
  }
}
