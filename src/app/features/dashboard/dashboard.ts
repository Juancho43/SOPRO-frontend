import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RitualHelper } from '../rituals/logic/ritual-helper';
import { DashboardLayoutService } from './widgets/dashboard-layout.service';
import { DashboardWidgetId } from './widgets/widget.model';
import { WidgetCatalogModalComponent } from './widgets/widget-catalog-modal/widget-catalog-modal.component';
import { WidgetShellComponent } from './widgets/widget-shell/widget-shell.component';

@Component({
  selector: 'app-dashboard',
  imports: [CdkDropList, CdkDrag, WidgetShellComponent, WidgetCatalogModalComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly router = inject(Router);
  private readonly ritualHelper = inject(RitualHelper);
  protected readonly layout = inject(DashboardLayoutService);

  protected readonly showTodaysRitual = computed(() => this.ritualHelper.showTodaysRitual());
  protected readonly activeWidgets = this.layout.activeWidgets;
  protected readonly availableWidgets = this.layout.availableWidgets;
  protected readonly isEditMode = this.layout.isEditMode;
  protected readonly isCatalogOpen = this.layout.isCatalogOpen;

  constructor() {
    effect(() => {
      if (this.ritualHelper.todaysRitualStatus() === false) {
        this.router.navigate(['/rituals/form']);
      }
    });
  }

  protected onDrop(event: CdkDragDrop<unknown>): void {
    this.layout.reorder(event.previousIndex, event.currentIndex);
  }

  protected onAddWidget(id: DashboardWidgetId): void {
    this.layout.addWidget(id);
    if (this.availableWidgets().length === 0) {
      this.layout.closeCatalog();
    }
  }

  protected onResetDefault(): void {
    this.layout.resetToDefault();
    this.layout.closeCatalog();
  }
}
