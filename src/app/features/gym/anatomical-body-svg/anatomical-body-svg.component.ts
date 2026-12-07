import { Component, input, output } from '@angular/core';
import { MuscleGroup } from '../logic/gym.model';

@Component({
  selector: 'app-anatomical-body-svg',
  imports: [],
  template: `
    <div class="flip-scene" [class.interactive]="interactive()" [class.compact]="compact()">
      <div class="flip-body" [class.flipped]="side() === 'BACK'">
        <!-- CARA FRONTAL -->
        <div class="flip-face front-face">
          <svg
            viewBox="0 0 140 240"
            class="anatomy-svg"
            role="img"
            aria-label="Modelo anatómico frontal"
          >
            <g class="base-frame">
              <ellipse cx="70" cy="22" rx="12" ry="15" />
              <path d="M63 36 L61 46 L48 51 L92 51 L79 46 L77 36 Z" />
              <path d="M53 125 L67 137 L73 137 L87 125 Z" />
              <ellipse cx="22" cy="144" rx="4.5" ry="6.5" />
              <ellipse cx="118" cy="144" rx="4.5" ry="6.5" />
              <path d="M49 221 L59 221 L60 229 L46 229 Z" />
              <path d="M81 221 L91 221 L94 229 L80 229 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('SHOULDERS')"
              [class.glowing]="isGlowing('SHOULDERS')"
              (click)="onSelect('SHOULDERS')"
            >
              <path d="M47 51 C36 53 30 61 30 72 C30 78 34 81 40 78 L47 65 Z" />
              <path d="M93 51 C104 53 110 61 110 72 C110 78 106 81 100 78 L93 65 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('CHEST')"
              [class.glowing]="isGlowing('CHEST')"
              (click)="onSelect('CHEST')"
            >
              <path d="M68.5 52 L48 53 L46 71 C50 77 59 78 68.5 74 Z" />
              <path d="M71.5 52 L92 53 L94 71 C90 77 81 78 71.5 74 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('BICEPS')"
              [class.glowing]="isGlowing('BICEPS')"
              (click)="onSelect('BICEPS')"
            >
              <path d="M31 76 C26 86 25 96 28 105 L38 104 C41 96 42 86 40 79 Z" />
              <path d="M109 76 C114 86 115 96 112 105 L102 104 C99 96 98 86 100 79 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('FOREARMS')"
              [class.glowing]="isGlowing('FOREARMS')"
              (click)="onSelect('FOREARMS')"
            >
              <path d="M27 107 C22 117 20 128 21 137 L28 138 C32 128 35 117 37 106 Z" />
              <path d="M113 107 C118 117 120 128 119 137 L112 138 C108 128 105 117 103 106 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('CORE')"
              [class.glowing]="isGlowing('CORE')"
              (click)="onSelect('CORE')"
            >
              <path d="M47 74 L52 122 L57 122 L56 78 Z" />
              <path d="M93 74 L88 122 L83 122 L84 78 Z" />
              <rect x="58.5" y="77" width="10" height="12" rx="3" />
              <rect x="71.5" y="77" width="10" height="12" rx="3" />
              <rect x="58.5" y="91" width="10" height="12" rx="3" />
              <rect x="71.5" y="91" width="10" height="12" rx="3" />
              <rect x="59.5" y="105" width="9" height="15" rx="3" />
              <rect x="71.5" y="105" width="9" height="15" rx="3" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('QUADS')"
              [class.glowing]="isGlowing('QUADS')"
              (click)="onSelect('QUADS')"
            >
              <path d="M51 128 C45 145 45 163 49 178 L64 178 C67 164 68 146 66 138 Z" />
              <path d="M89 128 C95 145 95 163 91 178 L76 178 C73 164 72 146 74 138 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('CALVES')"
              [class.glowing]="isGlowing('CALVES')"
              (click)="onSelect('CALVES')"
            >
              <path d="M49 182 C45 194 46 207 50 219 L58 219 C62 207 63 194 62 182 Z" />
              <path d="M91 182 C95 194 94 207 90 219 L82 219 C78 207 77 194 78 182 Z" />
            </g>
          </svg>
        </div>

        <!-- CARA POSTERIOR -->
        <div class="flip-face back-face">
          <svg
            viewBox="0 0 140 240"
            class="anatomy-svg"
            role="img"
            aria-label="Modelo anatómico posterior"
          >
            <g class="base-frame">
              <ellipse cx="70" cy="22" rx="12" ry="15" />
              <ellipse cx="22" cy="144" rx="4.5" ry="6.5" />
              <ellipse cx="118" cy="144" rx="4.5" ry="6.5" />
              <path d="M49 221 L59 221 L60 229 L46 229 Z" />
              <path d="M81 221 L91 221 L94 229 L80 229 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('SHOULDERS')"
              [class.glowing]="isGlowing('SHOULDERS')"
              (click)="onSelect('SHOULDERS')"
            >
              <path d="M47 51 C36 53 30 61 30 72 C30 78 34 80 41 77 L48 63 Z" />
              <path d="M93 51 C104 53 110 61 110 72 C110 78 106 80 99 77 L92 63 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('BACK')"
              [class.glowing]="isGlowing('BACK')"
              (click)="onSelect('BACK')"
            >
              <path d="M62 37 L48 51 L70 76 L92 51 L78 37 Z" />
              <path d="M47 64 L52 114 L68.5 118 L68.5 78 Z" />
              <path d="M93 64 L88 114 L71.5 118 L71.5 78 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('TRICEPS')"
              [class.glowing]="isGlowing('TRICEPS')"
              (click)="onSelect('TRICEPS')"
            >
              <path d="M31 76 C26 86 25 96 28 105 L38 104 C41 96 42 86 40 79 Z" />
              <path d="M109 76 C114 86 115 96 112 105 L102 104 C99 96 98 86 100 79 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('FOREARMS')"
              [class.glowing]="isGlowing('FOREARMS')"
              (click)="onSelect('FOREARMS')"
            >
              <path d="M27 107 C22 117 20 128 21 137 L28 138 C32 128 35 117 37 106 Z" />
              <path d="M113 107 C118 117 120 128 119 137 L112 138 C108 128 105 117 103 106 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('GLUTES')"
              [class.glowing]="isGlowing('GLUTES')"
              (click)="onSelect('GLUTES')"
            >
              <path d="M52 116 C46 123 46 135 53 141 L69 140 L69 119 Z" />
              <path d="M88 116 C94 123 94 135 87 141 L71 140 L71 119 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('HAMSTRINGS')"
              [class.glowing]="isGlowing('HAMSTRINGS')"
              (click)="onSelect('HAMSTRINGS')"
            >
              <path d="M50 143 C46 155 46 168 50 178 L64 178 C66 167 67 155 66 143 Z" />
              <path d="M90 143 C94 155 94 168 90 178 L76 178 C74 167 73 155 74 143 Z" />
            </g>

            <g
              class="muscle-group"
              [class.highlighted]="isHighlighted('CALVES')"
              [class.glowing]="isGlowing('CALVES')"
              (click)="onSelect('CALVES')"
            >
              <path d="M49 182 C44 193 45 206 50 219 L58 219 C63 206 64 193 62 182 Z" />
              <path d="M91 182 C96 193 95 206 90 219 L82 219 C77 206 76 193 78 182 Z" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .flip-scene {
      width: 100%;
      height: 100%;
      perspective: 750px;
    }

    .flip-body {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);

      &.flipped {
        transform: rotateY(180deg);
      }
    }

    .flip-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .back-face {
      transform: rotateY(180deg);
    }

    .anatomy-svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .base-frame {
      fill: var(--md-sys-color-on-primary-container);
      opacity: 0.35;
    }

    .muscle-group {
      fill: var(--md-sys-color-on-primary-container);
      opacity: 0.78;
      transition: fill 0.2s ease, opacity 0.2s ease, filter 0.25s ease;

      &.highlighted {
        fill: var(--md-sys-color-primary);
        opacity: 1;
      }

      &.glowing {
        fill: #22c55e;
        opacity: 1;
        filter: drop-shadow(0 0 6px rgba(34, 197, 94, 0.75));
      }
    }

    .flip-scene.interactive .muscle-group {
      cursor: pointer;

      &:hover {
        opacity: 1;
        fill: var(--md-sys-color-primary);
      }
    }
  `,
})
export class AnatomicalBodySvgComponent {
  public readonly side = input<'FRONT' | 'BACK'>('FRONT');
  public readonly highlightedMuscles = input<readonly MuscleGroup[]>([]);
  public readonly glowingMuscles = input<readonly MuscleGroup[]>([]);
  public readonly interactive = input<boolean>(false);
  public readonly compact = input<boolean>(false);

  public readonly muscleSelected = output<MuscleGroup>();

  protected isHighlighted(muscle: MuscleGroup): boolean {
    return this.highlightedMuscles().includes(muscle);
  }

  protected isGlowing(muscle: MuscleGroup): boolean {
    return this.glowingMuscles().includes(muscle);
  }

  protected onSelect(muscle: MuscleGroup): void {
    if (this.interactive()) {
      this.muscleSelected.emit(muscle);
    }
  }
}
