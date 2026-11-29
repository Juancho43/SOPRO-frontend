import { Component, computed, inject } from '@angular/core';
import { FocumateHelper } from '../../../focusmate/logic/focumate-helper';
import { SessionsAccordion } from '../../../focusmate/sessions-accordion/sessions-accordion';

@Component({
  selector: 'app-focusmate-widget',
  imports: [SessionsAccordion],
  template: `<app-sessions-accordion [sessions]="sessions()" />`,
})
export class FocusmateWidgetComponent {
  private readonly focusmate = inject(FocumateHelper);
  protected readonly sessions = computed(() => this.focusmate.futureSessions() ?? []);
}
