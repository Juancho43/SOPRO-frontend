import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { calculateBiometricPreview, formatBiologicalSexLabel } from '../logic/gym-engine';
import { GymHelper } from '../logic/gym-helper';
import { BiologicalSex, BiometricLog, UpsertBiometricDto } from '../logic/gym.model';
import { AnatomicalBodySvgComponent } from '../anatomical-body-svg/anatomical-body-svg.component';

@Component({
  selector: 'app-biometrics-panel',
  imports: [ReactiveFormsModule, DecimalPipe, DatePipe, AnatomicalBodySvgComponent],
  templateUrl: './biometrics-panel.component.html',
  styleUrl: './biometrics-panel.component.scss',
})
export class BiometricsPanelComponent {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly gymHelper = inject(GymHelper);

  protected readonly isSaving = signal<boolean>(false);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  private hydratedOnce = false;

  protected readonly sexOptions: readonly { value: BiologicalSex; label: string }[] = [
    { value: 'MALE', label: 'Masculino' },
    { value: 'FEMALE', label: 'Femenino' },
    { value: 'OTHER_NORMALIZED', label: 'Normalizado' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    biologicalSex: ['MALE' as BiologicalSex, [Validators.required]],
    heightCm: [175, [Validators.required, Validators.min(100), Validators.max(250)]],
    weightKg: [75, [Validators.required, Validators.min(30), Validators.max(300)]],
    age: [28, [Validators.required, Validators.min(12), Validators.max(120)]],
    bodyFatPercentage: [null as number | null, [Validators.min(3), Validators.max(60)]],
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() }
  );

  protected readonly livePreview = computed(() => {
    const raw = this.formValue();
    return calculateBiometricPreview(
      Number(raw.heightCm ?? 175),
      Number(raw.weightKg ?? 75),
      Number(raw.age ?? 28),
      (raw.biologicalSex as BiologicalSex) ?? 'MALE',
      raw.bodyFatPercentage !== null && raw.bodyFatPercentage !== undefined && String(raw.bodyFatPercentage) !== ''
        ? Number(raw.bodyFatPercentage)
        : null
    );
  });

  protected readonly mbDelta = computed(() => {
    const saved = this.gymHelper.biometricProfile();
    if (!saved?.configured) return 0;
    return Math.round((this.livePreview().calculatedMb - saved.currentMb) * 100) / 100;
  });

  protected readonly sparklinePoints = computed<string>(() => {
    const logs = [...this.gymHelper.biometricHistory()].reverse();
    if (logs.length < 2) return '';

    const weights = logs.map((l) => l.weightKg);
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const span = Math.max(0.5, maxW - minW);

    const width = 280;
    const height = 44;
    const pad = 6;

    return logs
      .map((entry, idx) => {
        const x = pad + (idx / (logs.length - 1)) * (width - pad * 2);
        const y = height - pad - ((entry.weightKg - minW) / span) * (height - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  constructor() {
    effect(() => {
      const profile = this.gymHelper.biometricProfile();
      if (profile?.configured && !this.hydratedOnce) {
        this.hydratedOnce = true;
        this.form.patchValue(
          {
            biologicalSex: profile.biologicalSex,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
            age: profile.age,
            bodyFatPercentage: profile.bodyFatPercentage ?? null,
          },
          { emitEvent: true }
        );
      }
    });
  }

  protected selectSex(sex: BiologicalSex): void {
    this.form.controls.biologicalSex.setValue(sex);
  }

  protected stepNumber(
    field: 'heightCm' | 'weightKg' | 'age' | 'bodyFatPercentage',
    delta: number,
    min: number,
    max: number
  ): void {
    const ctrl = this.form.controls[field];
    const currentRaw = ctrl.value;
    const fallback = field === 'bodyFatPercentage' ? this.livePreview().effectiveBodyFat : min;
    const base = typeof currentRaw === 'number' && Number.isFinite(currentRaw) ? currentRaw : fallback;
    const next = Math.min(max, Math.max(min, Math.round((base + delta) * 10) / 10));
    ctrl.setValue(next as never);
    ctrl.markAsDirty();
  }

  protected clearBodyFat(): void {
    this.form.controls.bodyFatPercentage.setValue(null);
    this.form.controls.bodyFatPercentage.markAsDirty();
  }

  protected formatSex(sex?: BiologicalSex | null): string {
    return formatBiologicalSexLabel(sex);
  }

  protected getWeightDelta(index: number, history: BiometricLog[]): number | null {
    const current = history[index];
    const older = history[index + 1];
    if (!current || !older) return null;
    return Math.round((current.weightKg - older.weightKg) * 10) / 10;
  }

  protected onSubmit(): void {
    this.feedbackMessage.set(null);
    this.saveError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError.set('Revisá los rangos numéricos antes de guardar.');
      return;
    }

    const raw = this.form.getRawValue();
    const hasBf =
      raw.bodyFatPercentage !== null &&
      raw.bodyFatPercentage !== undefined &&
      String(raw.bodyFatPercentage) !== '';

    const dto: UpsertBiometricDto = {
      biologicalSex: raw.biologicalSex,
      heightCm: Number(raw.heightCm),
      weightKg: Number(raw.weightKg),
      age: Math.round(Number(raw.age)),
      bodyFatPercentage: hasBf ? Number(raw.bodyFatPercentage) : null,
    };

    this.isSaving.set(true);
    this.gymHelper
      .updateBiometrics(dto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.hydratedOnce = true;
          this.feedbackMessage.set(res.message || 'Datos biométricos guardados.');
        },
        error: (err) => {
          this.isSaving.set(false);
          const msg = err?.error?.error || 'No se pudieron guardar los datos biométricos.';
          this.saveError.set(msg);
        },
      });
  }
}
