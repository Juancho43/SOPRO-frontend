import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthHelper } from '../../login/logic/auth-helper';
import { DashboardLayoutService } from './dashboard-layout.service';
import {
  DASHBOARD_LAYOUT_STORAGE,
  DashboardLayoutState,
  DashboardLayoutStorage,
} from './widget.model';

class InMemoryLayoutStorage implements DashboardLayoutStorage {
  public readonly data = new Map<string, DashboardLayoutState>();

  load(userId: string): DashboardLayoutState | null {
    return this.data.get(userId) ?? null;
  }

  save(userId: string, state: DashboardLayoutState): void {
    this.data.set(userId, state);
  }
}

describe('DashboardLayoutService', () => {
  let service: DashboardLayoutService;
  let storage: InMemoryLayoutStorage;

  beforeEach(() => {
    storage = new InMemoryLayoutStorage();
    TestBed.configureTestingModule({
      providers: [
        DashboardLayoutService,
        { provide: DASHBOARD_LAYOUT_STORAGE, useValue: storage },
        { provide: AuthHelper, useValue: { getUserId: () => 'user-test' } },
      ],
    });
    service = TestBed.inject(DashboardLayoutService);
  });

  it('defaults to only the Focusmate widget for a new user', () => {
    expect(service.activeWidgetIds()).toEqual(['focusmate']);
    expect(service.activeWidgets().map((w) => w.id)).toEqual(['focusmate']);
    expect(service.availableWidgets().length).toBe(17);
  });

  it('adds widgets without duplicates and persists layout', () => {
    service.addWidget('finance');
    service.addWidget('daily-goals');
    service.addWidget('finance');

    expect(service.activeWidgetIds()).toEqual(['focusmate', 'finance', 'daily-goals']);
    expect(storage.load('user-test')?.activeWidgetIds).toEqual([
      'focusmate',
      'finance',
      'daily-goals',
    ]);
  });

  it('reorders and moves widgets cleanly', () => {
    service.addWidget('finance');
    service.addWidget('challenges');

    service.reorder(2, 0);
    expect(service.activeWidgetIds()).toEqual(['challenges', 'focusmate', 'finance']);

    service.moveWidget(0, 1);
    expect(service.activeWidgetIds()).toEqual(['focusmate', 'challenges', 'finance']);
  });

  it('removes widgets and restores default layout', () => {
    service.addWidget('streak');
    service.removeWidget('focusmate');
    expect(service.activeWidgetIds()).toEqual(['streak']);

    service.resetToDefault();
    expect(service.activeWidgetIds()).toEqual(['focusmate']);
  });
});
