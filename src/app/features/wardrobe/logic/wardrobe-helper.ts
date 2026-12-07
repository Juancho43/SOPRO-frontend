import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  countGarmentsByCategory,
  formatLocalDate,
  getMondayOfWeek,
  shiftDateDays,
} from './wardrobe-engine';
import { WardrobeHttp } from './wardrobe-http';
import {
  Garment,
  GarmentStatus,
  Outfit,
  OutfitSchedule,
  ScheduleStatus,
  SizeProfile,
  UpsertGarmentDto,
  UpsertOutfitDto,
  UpsertScheduleDto,
  UpsertSizeProfileDto,
  WardrobeSummary,
} from './wardrobe.model';

@Injectable({
  providedIn: 'root',
})
export class WardrobeHelper {
  private readonly http = inject(WardrobeHttp);

  public readonly garments = signal<Garment[]>([]);
  public readonly outfits = signal<Outfit[]>([]);
  public readonly weekMonday = signal<string>(getMondayOfWeek(new Date()));
  public readonly weekSchedules = signal<OutfitSchedule[]>([]);
  public readonly summary = signal<WardrobeSummary | null>(null);
  public readonly sizeProfile = signal<SizeProfile | null>(null);

  public readonly loading = signal<boolean>(false);
  public readonly saving = signal<boolean>(false);
  public readonly error = signal<string | null>(null);
  public readonly toast = signal<string | null>(null);

  // Estado compartido entre Vestidor, Wishlist y Calendario para flujos fluidos
  public readonly studioOutfitToLoad = signal<Outfit | null>(null);
  public readonly studioGarmentToAdd = signal<Garment | null>(null);
  public readonly calendarOutfitToPlan = signal<Outfit | null>(null);

  // Borradores en memoria para el formulario de prendas/deseados (no perder progreso al cerrar sin querer)
  private readonly garmentDrafts = new Map<'catalog' | 'wishlist', UpsertGarmentDto>();

  public getGarmentDraft(mode: 'catalog' | 'wishlist'): UpsertGarmentDto | null {
    return this.garmentDrafts.get(mode) ?? null;
  }

  public saveGarmentDraft(mode: 'catalog' | 'wishlist', draft: UpsertGarmentDto): void {
    this.garmentDrafts.set(mode, { ...draft });
  }

  public clearGarmentDraft(mode: 'catalog' | 'wishlist'): void {
    this.garmentDrafts.delete(mode);
  }

  public readonly ownedGarments = computed(() =>
    this.garments().filter((g) => g.status !== 'wishlist')
  );

  public readonly wishlistGarments = computed(() =>
    this.garments().filter((g) => g.status === 'wishlist')
  );

  public readonly wishlistTotalPrice = computed(() =>
    this.wishlistGarments().reduce((sum, g) => sum + (g.price || 0), 0)
  );

  public readonly categoryCounts = computed(() => countGarmentsByCategory(this.ownedGarments()));

  public readonly wishlistCategoryCounts = computed(() =>
    countGarmentsByCategory(this.wishlistGarments())
  );

  public readonly availableGarmentsCount = computed(
    () => this.ownedGarments().filter((g) => g.status === 'available').length
  );

  public readonly laundryGarmentsCount = computed(
    () => this.ownedGarments().filter((g) => g.status === 'laundry').length
  );

  public readonly todaySchedule = computed<OutfitSchedule | null>(() => {
    const today = formatLocalDate(new Date());
    const fromWeek = this.weekSchedules().find((s) => s.planned_date === today);
    if (fromWeek) return fromWeek;
    return this.summary()?.today_schedule ?? null;
  });

  public readonly schedulesByDate = computed<Record<string, OutfitSchedule>>(() => {
    const map: Record<string, OutfitSchedule> = {};
    for (const sc of this.weekSchedules()) {
      map[sc.planned_date] = sc;
    }
    return map;
  });

  private initialized = false;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  public async ensureLoaded(force = false): Promise<void> {
    if (this.initialized && !force) return;
    await this.refreshAll();
  }

  public async refreshAll(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const from = this.weekMonday();
      const to = shiftDateDays(from, 6);
      const [garments, outfits, schedResp, summary, sizeProfile] = await Promise.all([
        firstValueFrom(this.http.listGarments()),
        firstValueFrom(this.http.listOutfits()),
        firstValueFrom(this.http.listSchedules(from, to)),
        firstValueFrom(this.http.getSummary()),
        firstValueFrom(this.http.getSizeProfile()),
      ]);
      this.garments.set(garments);
      this.outfits.set(outfits);
      this.weekSchedules.set(schedResp?.schedules ?? []);
      this.summary.set(summary);
      this.sizeProfile.set(sizeProfile);
      this.initialized = true;
    } catch {
      this.error.set('No se pudo cargar el Ropero Virtual.');
    } finally {
      this.loading.set(false);
    }
  }

  public async refreshSummary(): Promise<void> {
    try {
      const summary = await firstValueFrom(this.http.getSummary());
      this.summary.set(summary);
    } catch {
      // Silencioso en refrescos secundarios
    }
  }

  public async loadWeek(mondayDateStr: string): Promise<void> {
    this.weekMonday.set(mondayDateStr);
    const to = shiftDateDays(mondayDateStr, 6);
    try {
      const resp = await firstValueFrom(this.http.listSchedules(mondayDateStr, to));
      this.weekSchedules.set(resp?.schedules ?? []);
    } catch {
      this.error.set('No se pudo cargar la semana del calendario.');
    }
  }

  public async navigateWeek(deltaWeeks: number): Promise<void> {
    const nextMonday = shiftDateDays(this.weekMonday(), deltaWeeks * 7);
    await this.loadWeek(nextMonday);
  }

  public async goToCurrentWeek(): Promise<void> {
    await this.loadWeek(getMondayOfWeek(new Date()));
  }

  // --- HU 6.1: CRUD de Prendas ---
  public async uploadGarmentImage(file: File): Promise<string> {
    return firstValueFrom(this.http.uploadImage(file));
  }

  public async createGarment(dto: UpsertGarmentDto): Promise<Garment> {
    this.saving.set(true);
    this.error.set(null);
    try {
      const created = await firstValueFrom(this.http.createGarment(dto));
      this.garments.update((list) => [created, ...list]);
      void this.refreshSummary();
      this.showToast(`Prenda "${created.name}" agregada al ropero`);
      return created;
    } finally {
      this.saving.set(false);
    }
  }

  public async updateGarment(id: string, dto: UpsertGarmentDto): Promise<Garment> {
    this.saving.set(true);
    this.error.set(null);
    try {
      const updated = await firstValueFrom(this.http.updateGarment(id, dto));
      this.garments.update((list) => list.map((g) => (g.id === id ? updated : g)));
      // Refrescar outfits para reflejar nuevos nombres/fotos
      const outfits = await firstValueFrom(this.http.listOutfits());
      this.outfits.set(outfits);
      void this.refreshSummary();
      this.showToast(`Prenda "${updated.name}" actualizada`);
      return updated;
    } finally {
      this.saving.set(false);
    }
  }

  public async toggleGarmentStatus(garment: Garment): Promise<Garment> {
    const nextStatus: GarmentStatus = garment.status === 'available' ? 'laundry' : 'available';
    const updated = await firstValueFrom(this.http.updateGarmentStatus(garment.id, nextStatus));
    this.garments.update((list) => list.map((g) => (g.id === garment.id ? updated : g)));
    // Sincronizar en outfits hidratados
    this.outfits.update((outfits) =>
      outfits.map((o) => ({
        ...o,
        items: o.items.map((it) =>
          it.garment_id === garment.id ? { ...it, garment: updated } : it
        ),
      }))
    );
    void this.refreshSummary();
    this.showToast(
      nextStatus === 'laundry'
        ? `"${garment.name}" marcada En lavado`
        : `"${garment.name}" marcada Disponible`
    );
    return updated;
  }

  public async markWishlistPurchased(garment: Garment): Promise<Garment> {
    const updated = await firstValueFrom(this.http.updateGarmentStatus(garment.id, 'available'));
    this.garments.update((list) => list.map((g) => (g.id === garment.id ? updated : g)));
    this.outfits.update((outfits) =>
      outfits.map((o) => ({
        ...o,
        items: o.items.map((it) =>
          it.garment_id === garment.id ? { ...it, garment: updated } : it
        ),
      }))
    );
    void this.refreshSummary();
    this.showToast(`"${garment.name}" marcada como comprada y movida al Catálogo`);
    return updated;
  }

  public async deleteGarment(garment: Garment): Promise<void> {
    await firstValueFrom(this.http.deleteGarment(garment.id));
    this.garments.update((list) => list.filter((g) => g.id !== garment.id));
    this.outfits.update((outfits) =>
      outfits.map((o) => ({
        ...o,
        items: o.items.filter((it) => it.garment_id !== garment.id),
      }))
    );
    void this.refreshSummary();
    this.showToast(`Prenda "${garment.name}" eliminada`);
  }

  // --- HU 6.2: CRUD de Outfits ---
  public async createOutfit(dto: UpsertOutfitDto): Promise<Outfit> {
    this.saving.set(true);
    this.error.set(null);
    try {
      const created = await firstValueFrom(this.http.createOutfit(dto));
      this.outfits.update((list) => [created, ...list]);
      void this.refreshSummary();
      this.showToast(`Outfit "${created.name}" guardado`);
      return created;
    } finally {
      this.saving.set(false);
    }
  }

  public async updateOutfit(id: string, dto: UpsertOutfitDto): Promise<Outfit> {
    this.saving.set(true);
    this.error.set(null);
    try {
      const updated = await firstValueFrom(this.http.updateOutfit(id, dto));
      this.outfits.update((list) => list.map((o) => (o.id === id ? updated : o)));
      await this.loadWeek(this.weekMonday());
      void this.refreshSummary();
      this.showToast(`Outfit "${updated.name}" actualizado`);
      return updated;
    } finally {
      this.saving.set(false);
    }
  }

  public async deleteOutfit(outfit: Outfit): Promise<void> {
    await firstValueFrom(this.http.deleteOutfit(outfit.id));
    this.outfits.update((list) => list.filter((o) => o.id !== outfit.id));
    this.weekSchedules.update((list) => list.filter((s) => s.outfit_id !== outfit.id));
    void this.refreshSummary();
    this.showToast(`Outfit "${outfit.name}" eliminado`);
  }

  // --- HU 6.2: Calendario Semanal ---
  public async assignOutfitToDate(
    plannedDate: string,
    dto: UpsertScheduleDto
  ): Promise<OutfitSchedule> {
    this.saving.set(true);
    try {
      const saved = await firstValueFrom(this.http.upsertSchedule(plannedDate, dto));
      const weekStart = this.weekMonday();
      const weekEnd = shiftDateDays(weekStart, 6);
      if (plannedDate >= weekStart && plannedDate <= weekEnd) {
        this.weekSchedules.update((list) => {
          const exists = list.some((s) => s.planned_date === plannedDate);
          if (exists) {
            return list.map((s) => (s.planned_date === plannedDate ? saved : s));
          }
          return [...list, saved].sort((a, b) => a.planned_date.localeCompare(b.planned_date));
        });
      }
      await this.refreshSummary();
      this.showToast(`Outfit planificado para el ${plannedDate}`);
      return saved;
    } finally {
      this.saving.set(false);
    }
  }

  public async toggleScheduleStatus(schedule: OutfitSchedule): Promise<OutfitSchedule> {
    const nextStatus: ScheduleStatus = schedule.status === 'worn' ? 'planned' : 'worn';
    const updated = await firstValueFrom(
      this.http.updateScheduleStatus(schedule.planned_date, nextStatus)
    );
    this.weekSchedules.update((list) =>
      list.map((s) => (s.planned_date === schedule.planned_date ? updated : s))
    );
    await this.refreshSummary();
    this.showToast(
      nextStatus === 'worn' ? 'Outfit marcado como Usado' : 'Outfit vuelto a Planificado'
    );
    return updated;
  }

  public async removeSchedule(plannedDate: string): Promise<void> {
    await firstValueFrom(this.http.deleteSchedule(plannedDate));
    this.weekSchedules.update((list) => list.filter((s) => s.planned_date !== plannedDate));
    await this.refreshSummary();
    this.showToast('Planificación quitada del calendario');
  }

  public async saveSizeProfile(dto: UpsertSizeProfileDto): Promise<SizeProfile> {
    this.saving.set(true);
    try {
      const saved = await firstValueFrom(this.http.updateSizeProfile(dto));
      this.sizeProfile.set(saved);
      this.showToast('Talles y medidas guardados');
      return saved;
    } finally {
      this.saving.set(false);
    }
  }

  public showToast(message: string): void {
    this.toast.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toast.set(null);
    }, 3200);
  }
}
