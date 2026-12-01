import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-month-selector',
  imports: [],
  templateUrl: './month-selector.component.html',
  styleUrl: './month-selector.component.scss',
})
export class MonthSelectorComponent {
  public label = input.required<string>();
  public isCurrentMonth = input<boolean>(true);

  public previous = output<void>();
  public next = output<void>();
  public resetToday = output<void>();
}
