import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { TrophyHTTP } from '../logic/trophy-http';
import { HabitHTTP } from '../logic/habit-http';
import { ShowcaseTrophy, SynergyStatus } from '../logic/Trophy';
import { TrophyCardComponent } from './trophy-card.component';
import { TrophyForm } from '../trophy-form/trophy-form';
import { CompoundTrophyForm } from '../compound-trophy-form/compound-trophy-form';
import { TrophyDetailModalComponent } from './trophy-detail-modal.component';
import {
  SynergyTrophyCardComponent,
  SynergyTrophyModel,
} from '../compound-trophies-view/synergy-trophy-card.component';

export type TrophyFilter = 'all' | 'simple' | 'synergies';

@Component({
  selector: 'app-trophies-view',
  standalone: true,
  imports: [CommonModule, TrophyCardComponent, SynergyTrophyCardComponent],
  templateUrl: './trophies-view.html',
  styleUrl: './trophies-view.scss',
})
export class TrophiesView implements OnInit {
  private trophyHttp = inject(TrophyHTTP);
  private habitHttp = inject(HabitHTTP);
  private dialog = inject(MatDialog);
  private route = inject(ActivatedRoute, { optional: true });

  trophies = signal<ShowcaseTrophy[]>([]);
  currentStreaks = signal<Record<string, number>>({});
  synergyStatuses = signal<Record<string, SynergyStatus>>({});
  activeFilter = signal<TrophyFilter>('all');
  loading = signal<boolean>(true);

  private isSynergyTrophy(t: ShowcaseTrophy): boolean {
    return (
      t.isSynergy === true ||
      t.target_type === 'synergy' ||
      (t.conditions != null && t.conditions.length > 1) ||
      t.conditionType === 'synergy' ||
      t.conditionType === 'compound'
    );
  }

  simpleTrophies = computed(() =>
    this.trophies().filter((t) => !this.isSynergyTrophy(t))
  );

  synergyTrophies = computed<SynergyTrophyModel[]>(() =>
    this.trophies()
      .filter((t) => this.isSynergyTrophy(t))
      .map((t) => ({
        id: t.id,
        name: t.name || t.title || 'Sinergia',
        description: t.description,
        rarity: (t.required_streak_days ?? t.targetValue ?? 0) >= 21 ? 'Legendary' : 'Epic',
        icon: t.icon || 'hub',
        requiredStreakDays: t.required_streak_days ?? t.targetValue ?? 15,
      }))
  );

  showSimpleSection = computed(
    () =>
      (this.activeFilter() === 'all' || this.activeFilter() === 'simple') &&
      this.simpleTrophies().length > 0
  );

  showSynergySection = computed(
    () =>
      (this.activeFilter() === 'all' || this.activeFilter() === 'synergies') &&
      this.synergyTrophies().length > 0
  );

  isEmptyForCurrentFilter = computed(() => {
    const f = this.activeFilter();
    if (f === 'simple') return this.simpleTrophies().length === 0;
    if (f === 'synergies') return this.synergyTrophies().length === 0;
    return this.trophies().length === 0;
  });

  ngOnInit() {
    const qp = this.route?.snapshot?.queryParamMap?.get('filter');
    if (qp === 'simple' || qp === 'synergies' || qp === 'all') {
      this.activeFilter.set(qp);
    }
    this.loadShowcase();
  }

  setFilter(filter: TrophyFilter) {
    this.activeFilter.set(filter);
  }

  loadShowcase() {
    this.loading.set(true);

    // GET /api/v1/trophies (con paginación/filtros)
    this.trophyHttp.listTrophies({ limit: 100 }).subscribe({
      next: (res) => {
        const list = res?.trophies || [];
        // Normalizamos compatibilidad de campos
        const normalized = list.map((t) => ({
          ...t,
          unlocked: t.unlocked ?? t.isUnlocked ?? false,
          targetValue: t.required_streak_days ?? t.targetValue ?? 0,
        }));

        this.trophies.set(normalized);
        this.loadHabitStreaks(normalized);
        this.loadSynergyStatuses(normalized.filter((t) => this.isSynergyTrophy(t)));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error al cargar vitrina de trofeos:', err);
        this.loading.set(false);
      },
    });
  }

  private loadSynergyStatuses(synergyList: ShowcaseTrophy[]) {
    synergyList.forEach((s) => {
      this.trophyHttp.getTrophyDetails(s.id).subscribe({
        next: (status) => {
          this.synergyStatuses.update((cur) => ({
            ...cur,
            [s.id]: status,
          }));
        },
        error: (err) => {
          console.error(`Error al cargar status de sinergia ${s.id}:`, err);
        },
      });
    });
  }

  private loadHabitStreaks(trophyList: ShowcaseTrophy[]) {
    this.habitHttp.listHabits().subscribe({
      next: (habits) => {
        const streaksMap: Record<string, number> = {};
        const habitsById = new Map(habits.map((h) => [h.id, h.currentStreak]));

        trophyList.forEach((t) => {
          if (t.habit_id) {
            streaksMap[t.id] = habitsById.get(t.habit_id) || 0;
          } else if (t.targetHabitIds && t.targetHabitIds.length > 0) {
            const hStreak = habitsById.get(t.targetHabitIds[0]) || 0;
            streaksMap[t.id] = hStreak;
          } else if (t.conditions && t.conditions.length > 0) {
            const minStreak = Math.min(
              ...t.conditions.map((c) => habitsById.get(c.habit_id) || 0)
            );
            streaksMap[t.id] = minStreak;
          } else {
            streaksMap[t.id] = t.unlocked ? (t.required_streak_days || t.targetValue || 0) : 0;
          }
        });

        this.currentStreaks.set(streaksMap);
      },
      error: (err) => {
        console.error('Error al cargar rachas de hábitos:', err);
      },
    });
  }

  openCreateTrophyModal() {
    const dialogRef = this.dialog.open(TrophyForm, {
      panelClass: 'modal-transparente',
      maxWidth: '92vw',
      width: '380px',
    });

    dialogRef.afterClosed().subscribe((created) => {
      if (created) {
        this.loadShowcase();
      }
    });
  }

  openCreateCompoundModal() {
    const dialogRef = this.dialog.open(CompoundTrophyForm, {
      panelClass: 'modal-transparente',
      maxWidth: '92vw',
      width: '380px',
    });

    dialogRef.afterClosed().subscribe((created) => {
      if (created) {
        this.loadShowcase();
      }
    });
  }

  openTrophyDetail(trophy: ShowcaseTrophy) {
    const streak = this.currentStreaks()[trophy.id] || 0;
    const dialogRef = this.dialog.open(TrophyDetailModalComponent, {
      panelClass: 'modal-transparente',
      maxWidth: '92vw',
      width: '420px',
      data: {
        trophy,
        currentStreak: streak,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.deleted) {
        this.loadShowcase();
      } else if (result?.edit && result?.trophy) {
        this.openEditTrophyModal(result.trophy, result.habitIds);
      }
    });
  }

  openSynergyDetail(syn: SynergyTrophyModel) {
    const status = this.synergyStatuses()[syn.id];
    const existing = this.trophies().find((t) => t.id === syn.id);
    const trophyForModal: ShowcaseTrophy = {
      ...(existing || {}),
      id: syn.id,
      name: syn.name,
      title: syn.name,
      description: syn.description,
      icon: syn.icon || 'hub',
      isSynergy: true,
      target_type: 'synergy',
      required_streak_days: syn.requiredStreakDays,
      unlocked: status?.isCompleted ?? status?.unlocked ?? status?.isUnlocked ?? existing?.unlocked ?? false,
      isUnlocked: status?.isCompleted ?? status?.unlocked ?? status?.isUnlocked ?? existing?.isUnlocked ?? false,
    };

    this.openTrophyDetail(trophyForModal);
  }

  openEditTrophyModal(trophy: ShowcaseTrophy, habitIds?: string[]) {
    if (this.isSynergyTrophy(trophy)) {
      const editRef = this.dialog.open(CompoundTrophyForm, {
        panelClass: 'modal-transparente',
        maxWidth: '92vw',
        width: '380px',
        data: { mode: 'edit', trophy, habitIds },
      });
      editRef.afterClosed().subscribe((updated) => {
        if (updated) this.loadShowcase();
      });
      return;
    }

    const editRef = this.dialog.open(TrophyForm, {
      panelClass: 'modal-transparente',
      maxWidth: '92vw',
      width: '380px',
      data: { mode: 'edit', trophy },
    });
    editRef.afterClosed().subscribe((updated) => {
      if (updated) this.loadShowcase();
    });
  }
}
