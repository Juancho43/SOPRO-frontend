import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { NgComponentOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { DashboardWidgetDefinition } from '../widget.model';

@Component({
  selector: 'app-widget-shell',
  imports: [NgComponentOutlet, CdkDragHandle],
  templateUrl: './widget-shell.component.html',
  styleUrl: './widget-shell.component.scss',
})
export class WidgetShellComponent {
  public readonly widget = input.required<DashboardWidgetDefinition>();
  public readonly isEditMode = input<boolean>(false);
  public readonly canMoveUp = input<boolean>(false);
  public readonly canMoveDown = input<boolean>(false);

  public readonly moveUp = output<void>();
  public readonly moveDown = output<void>();
  public readonly remove = output<void>();
}
