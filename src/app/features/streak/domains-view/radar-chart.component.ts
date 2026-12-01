import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface RadarAxis {
  label: string;
  value: number; // 0 a 100
  color: string;
}

@Component({
  selector: 'app-radar-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (axes().length < 3) {
      <!-- Con 1 o 2 dominios un radar colapsa a línea 1D: mostramos barras limpias -->
      <div class="bars-fallback">
        @for (axis of axes(); track axis.label) {
          <div class="bar-row">
            <div class="bar-header">
              <span class="bar-label">
                <span class="bar-dot" [style.background]="axis.color"></span>
                {{ axis.label }}
              </span>
              <span class="bar-value">{{ axis.value }}%</span>
            </div>
            <div class="bar-track">
              <div
                class="bar-fill"
                [style.width.%]="axis.value"
                [style.background]="axis.color"
              ></div>
            </div>
          </div>
        }
        <p class="radar-hint">
          <span class="material-symbols-outlined">radar</span>
          <span>Agregá al menos 3 dominios para activar el gráfico radar.</span>
        </p>
      </div>
    } @else {
      <div class="radar-wrapper">
        <svg [attr.viewBox]="'0 0 ' + size + ' ' + size" class="radar-svg">
          <defs>
            <radialGradient id="radarCenterGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.16" />
              <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0" />
            </radialGradient>
          </defs>

          <circle [attr.cx]="center" [attr.cy]="center" [attr.r]="radius" fill="url(#radarCenterGlow)" />

          @for (level of gridLevels; track level) {
            <polygon
              [attr.points]="getPolygonPoints(radius * level)"
              class="radar-grid-line"
            />
          }

          @for (axis of axesWithCoordinates(); track axis.label) {
            <line
              [attr.x1]="center"
              [attr.y1]="center"
              [attr.x2]="axis.xMax"
              [attr.y2]="axis.yMax"
              class="radar-axis-line"
            />
          }

          @if (hasNonZeroData() && dataPointsString()) {
            <polygon
              [attr.points]="dataPointsString()"
              class="radar-data-polygon"
            />
          }

          @for (pt of dataNodes(); track pt.label) {
            <circle
              [attr.cx]="pt.x"
              [attr.cy]="pt.y"
              r="4"
              [attr.fill]="pt.color"
              class="radar-node-point"
            />
          }

          @for (axis of axesWithCoordinates(); track axis.label) {
            <text
              [attr.x]="axis.xText"
              [attr.y]="axis.yText"
              text-anchor="middle"
              dominant-baseline="central"
              class="radar-label"
            >
              {{ axis.label }}
            </text>
          }
        </svg>
      </div>
    }
  `,
  styles: [`
    .bars-fallback {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 4px 0;
    }

    .bar-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .bar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.88rem;
    }

    .bar-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 600;
      color: var(--md-sys-color-on-surface);
    }

    .bar-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .bar-value {
      font-weight: 700;
      color: var(--md-sys-color-on-surface-variant);
    }

    .bar-track {
      width: 100%;
      height: 10px;
      border-radius: 999px;
      background: var(--md-sys-color-surface-container-highest);
      overflow: hidden;
    }

    .bar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.35s ease;
    }

    .radar-hint {
      margin: 4px 0 0;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.78rem;
      display: flex;
      align-items: center;
      gap: 8px;

      .material-symbols-outlined {
        font-size: 18px;
        color: var(--md-sys-color-primary);
      }
    }

    .radar-wrapper {
      width: 100%;
      max-width: 320px;
      margin: 0 auto;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .radar-svg {
      width: 100%;
      height: auto;
      overflow: visible;
    }

    .radar-grid-line {
      fill: none;
      stroke: var(--md-sys-color-outline-variant);
      stroke-width: 1;
      opacity: 0.7;
    }

    .radar-axis-line {
      stroke: var(--md-sys-color-outline-variant);
      stroke-dasharray: 2, 2;
      opacity: 0.7;
    }

    .radar-data-polygon {
      fill: rgba(255, 145, 0, 0.22);
      stroke: #ff9100;
      stroke-width: 2.5;
      stroke-linejoin: round;
      transition: all 0.4s ease;
    }

    .radar-node-point {
      stroke: var(--md-sys-color-surface);
      stroke-width: 1.5;
    }

    .radar-label {
      fill: var(--md-sys-color-on-surface-variant);
      font-size: 10px;
      font-weight: 600;
      font-family: inherit;
    }
  `],
})
export class RadarChartComponent {
  axes = input<RadarAxis[]>([]);

  readonly size = 280;
  readonly center = 140;
  readonly radius = 95;
  readonly gridLevels = [0.25, 0.5, 0.75, 1.0];

  hasNonZeroData = computed(() => this.axes().some((a) => a.value > 0));

  axesWithCoordinates = computed(() => {
    const list = this.axes();
    const count = list.length || 3;
    const angleStep = (2 * Math.PI) / count;

    return list.map((item, idx) => {
      const angle = idx * angleStep - Math.PI / 2;
      const xMax = this.center + this.radius * Math.cos(angle);
      const yMax = this.center + this.radius * Math.sin(angle);

      const labelDistance = this.radius + 24;
      const xText = this.center + labelDistance * Math.cos(angle);
      const yText = this.center + labelDistance * Math.sin(angle);

      return {
        ...item,
        angle,
        xMax,
        yMax,
        xText,
        yText,
      };
    });
  });

  dataNodes = computed(() => {
    return this.axesWithCoordinates().map((item) => {
      const val = Math.max(0, Math.min(100, item.value));
      const r = (val / 100) * this.radius;
      const x = this.center + r * Math.cos(item.angle);
      const y = this.center + r * Math.sin(item.angle);

      return {
        label: item.label,
        color: item.color || '#ff9100',
        x,
        y,
      };
    });
  });

  dataPointsString = computed(() => {
    const nodes = this.dataNodes();
    if (nodes.length < 3) return '';
    return nodes.map((n) => `${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' ');
  });

  getPolygonPoints(r: number): string {
    const count = this.axes().length || 5;
    const angleStep = (2 * Math.PI) / count;
    const points: string[] = [];

    for (let i = 0; i < count; i++) {
      const angle = i * angleStep - Math.PI / 2;
      const x = this.center + r * Math.cos(angle);
      const y = this.center + r * Math.sin(angle);
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }

    return points.join(' ');
  }
}
