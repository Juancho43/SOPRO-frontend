import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatMenuModule } from '@angular/material/menu';

export interface SplitButtonAction {
  id: string;
  label: string;
  icon?: string;
  description?: string;
}

@Component({
  selector: 'app-m3-split-button',
  imports: [CommonModule, MatMenuModule],
  templateUrl: './m3-split-button.component.html',
  styleUrl: './m3-split-button.component.scss',
})
export class M3SplitButtonComponent {
  primaryLabel = input<string>('Acción Principal');
  primaryIcon = input<string>('flag');
  variant = input<'filled' | 'tonal' | 'outlined' | 'elevated'>('filled');
  disabled = input<boolean>(false);
  options = input<SplitButtonAction[]>([]);

  primaryClick = output<void>();
  optionSelected = output<SplitButtonAction>();

  protected readonly isMenuOpen = signal(false);

  onPrimaryClick(event: MouseEvent) {
    if (this.disabled()) return;
    this.primaryClick.emit();
  }

  onSelectOption(option: SplitButtonAction) {
    this.optionSelected.emit(option);
  }
}
