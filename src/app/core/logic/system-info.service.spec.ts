import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { SystemInfoService } from './system-info.service';

describe('SystemInfoService', () => {
  let service: SystemInfoService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SystemInfoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads local system info from /api/system/info', async () => {
    const promise = service.loadInfo();

    const req = httpMock.expectOne(`${environment.apiUrl}/system/info`);
    expect(req.request.method).toBe('GET');
    req.flush({
      version: '1.0.0-local',
      app_mode: 'local',
      db_path: '/home/juan/.config/sopro/sopro.db',
      db_size_bytes: 65536,
      backup_dir: '/home/juan/.config/sopro/backups',
      last_backup_file: '',
      last_backup_at: null,
      focusmate_configured: true,
      timezone: 'America/Argentina/Buenos_Aires',
      local_user: { uid: 'local-owner', name: 'Juan', email: 'local@sopro.app' },
    });

    const res = await promise;
    expect(res?.app_mode).toBe('local');
    expect(service.info()?.focusmate_configured).toBe(true);
  });
});
