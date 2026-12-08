import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthHelper } from '../../login/logic/auth-helper';
import { DashboardLayoutService } from './dashboard-layout.service';
import {
  DASHBOARD_LAYOUT_STORAGE,
  DashboardLayoutState,
  DashboardLayoutStorage,
  DEFAULT_ACTIVE_WIDGET_IDS,
} from './widget.model';
import { ALL_DASHBOARD_WIDGETS } from './widget-registry';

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

  it('defaults to the curated daily cockpit widgets for a new user', () => {
    expect(service.activeWidgetIds()).toEqual([...DEFAULT_ACTIVE_WIDGET_IDS]);
    expect(service.activeWidgets().map((w) => w.id)).toEqual([...DEFAULT_ACTIVE_WIDGET_IDS]);
    expect(service.availableWidgets().length).toBe(
      ALL_DASHBOARD_WIDGETS.length - DEFAULT_ACTIVE_WIDGET_IDS.length
    );
  });

  it('adds widgets without duplicates and persists layout', () => {
    service.addWidget('challenges');
    service.addWidget('trophies');
    service.addWidget('challenges');

    const expected = [...DEFAULT_ACTIVE_WIDGET_IDS, 'challenges', 'trophies'];
    expect(service.activeWidgetIds()).toEqual(expected);
    expect(storage.load('user-test')?.activeWidgetIds).toEqual(expected);
  });

  it('reorders and moves widgets cleanly', () => {
    const initial = [...DEFAULT_ACTIVE_WIDGET_IDS];
    service.reorder(2, 0);
    expect(service.activeWidgetIds()[0]).toBe(initial[2]);

    service.moveWidget(0, 1);
    expect(service.activeWidgetIds()[1]).toBe(initial[2]);
  });

  it('removes widgets and restores default layout', () => {
    service.removeWidget('focusmate');
    expect(service.activeWidgetIds()).not.toContain('focusmate');

    service.resetToDefault();
    expect(service.activeWidgetIds()).toEqual([...DEFAULT_ACTIVE_WIDGET_IDS]);
  });
});
