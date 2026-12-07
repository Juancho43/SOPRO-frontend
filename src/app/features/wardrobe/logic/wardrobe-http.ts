import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  Garment,
  GarmentsListResponse,
  GarmentStatus,
  Outfit,
  OutfitSchedule,
  OutfitsListResponse,
  SchedulesListResponse,
  ScheduleStatus,
  SizeProfile,
  TodayScheduleResponse,
  UploadImageResponse,
  UpsertGarmentDto,
  UpsertOutfitDto,
  UpsertScheduleDto,
  UpsertSizeProfileDto,
  WardrobeSummary,
} from './wardrobe.model';

@Injectable({
  providedIn: 'root',
})
export class WardrobeHttp {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/v1/wardrobe`;

  getSummary(): Observable<WardrobeSummary> {
    return this.http.get<WardrobeSummary>(`${this.baseUrl}/summary`);
  }

  // --- HU 6.3: Talles y Medidas Corporales ---
  getSizeProfile(): Observable<SizeProfile> {
    return this.http.get<SizeProfile>(`${this.baseUrl}/sizes`);
  }

  updateSizeProfile(dto: UpsertSizeProfileDto): Observable<SizeProfile> {
    return this.http.put<SizeProfile>(`${this.baseUrl}/sizes`, dto);
  }

  // --- HU 6.1: Prendas ---
  listGarments(filters?: {
    category?: string;
    season?: string;
    color?: string;
    status?: string;
    q?: string;
  }): Observable<Garment[]> {
    let params = new HttpParams();
    if (filters?.category && filters.category !== 'all') {
      params = params.set('category', filters.category);
    }
    if (filters?.season && filters.season !== 'all') {
      params = params.set('season', filters.season);
    }
    if (filters?.color) {
      params = params.set('color', filters.color);
    }
    if (filters?.status && filters.status !== 'all') {
      params = params.set('status', filters.status);
    }
    if (filters?.q) {
      params = params.set('q', filters.q);
    }
    return this.http
      .get<GarmentsListResponse>(`${this.baseUrl}/garments`, { params })
      .pipe(map((res) => res?.garments ?? []));
  }

  createGarment(dto: UpsertGarmentDto): Observable<Garment> {
    return this.http.post<Garment>(`${this.baseUrl}/garments`, dto);
  }

  updateGarment(id: string, dto: UpsertGarmentDto): Observable<Garment> {
    return this.http.put<Garment>(`${this.baseUrl}/garments/${id}`, dto);
  }

  updateGarmentStatus(id: string, status: GarmentStatus): Observable<Garment> {
    return this.http.patch<Garment>(`${this.baseUrl}/garments/${id}/status`, { status });
  }

  deleteGarment(id: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.baseUrl}/garments/${id}`)
      .pipe(map(() => undefined));
  }

  uploadImage(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<UploadImageResponse>(`${this.baseUrl}/images`, formData)
      .pipe(map((res) => res.image_url));
  }

  // --- HU 6.2: Outfits ---
  listOutfits(): Observable<Outfit[]> {
    return this.http
      .get<OutfitsListResponse>(`${this.baseUrl}/outfits`)
      .pipe(map((res) => res?.outfits ?? []));
  }

  createOutfit(dto: UpsertOutfitDto): Observable<Outfit> {
    return this.http.post<Outfit>(`${this.baseUrl}/outfits`, dto);
  }

  updateOutfit(id: string, dto: UpsertOutfitDto): Observable<Outfit> {
    return this.http.put<Outfit>(`${this.baseUrl}/outfits/${id}`, dto);
  }

  deleteOutfit(id: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.baseUrl}/outfits/${id}`)
      .pipe(map(() => undefined));
  }

  // --- HU 6.2: Planificador Semanal ---
  listSchedules(from: string, to: string): Observable<SchedulesListResponse> {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get<SchedulesListResponse>(`${this.baseUrl}/calendar`, { params });
  }

  getTodaySchedule(): Observable<TodayScheduleResponse> {
    return this.http.get<TodayScheduleResponse>(`${this.baseUrl}/calendar/today`);
  }

  upsertSchedule(date: string, dto: UpsertScheduleDto): Observable<OutfitSchedule> {
    return this.http.put<OutfitSchedule>(`${this.baseUrl}/calendar/${date}`, dto);
  }

  updateScheduleStatus(date: string, status: ScheduleStatus): Observable<OutfitSchedule> {
    return this.http.patch<OutfitSchedule>(`${this.baseUrl}/calendar/${date}/status`, { status });
  }

  deleteSchedule(date: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.baseUrl}/calendar/${date}`)
      .pipe(map(() => undefined));
  }
}
