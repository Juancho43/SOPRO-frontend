import { describe, expect, it } from 'vitest';
import {
  addMonthsIsoDate,
  calculateBiometricPreview,
  calculateDensityMultiplier,
  calculateEstimatedXp,
  calculateHabitMultiplier,
  calculateRoutineCycleProgress,
  calculateSetVolumeKg,
  formatBiologicalSexLabel,
  formatMuscleLabel,
} from './gym-engine';

describe('gym-engine (HU 5.1)', () => {
  it('calcula masa magra, IMC y multiplicador dentro del rango [0.5, 2.0]', () => {
    const preview = calculateBiometricPreview(178, 78.5, 28, 'MALE', 15.0);
    expect(preview.isBodyFatEstimated).toBe(false);
    expect(preview.leanBodyMassKg).toBeCloseTo(66.72, 1);
    expect(preview.calculatedMb).toBeGreaterThanOrEqual(0.5);
    expect(preview.calculatedMb).toBeLessThanOrEqual(2.0);
    expect(preview.bmi).toBeCloseTo(24.78, 1);
  });

  it('estima el porcentaje de grasa cuando no se provee explícitamente', () => {
    const maleEst = calculateBiometricPreview(175, 75, 30, 'MALE', null);
    expect(maleEst.isBodyFatEstimated).toBe(true);
    expect(maleEst.effectiveBodyFat).toBe(18);

    const femaleEst = calculateBiometricPreview(163, 62, 30, 'FEMALE', undefined);
    expect(femaleEst.isBodyFatEstimated).toBe(true);
    expect(femaleEst.effectiveBodyFat).toBe(25);
  });

  it('aplica límites estrictos clamp [0.5, 2.0] en casos extremos', () => {
    const high = calculateBiometricPreview(220, 35, 65, 'MALE', 5);
    expect(high.calculatedMb).toBe(2.0);

    const low = calculateBiometricPreview(140, 220, 25, 'MALE', 55);
    expect(low.calculatedMb).toBe(0.5);
  });

  it('formatea etiquetas limpias de sexo biológico', () => {
    expect(formatBiologicalSexLabel('MALE')).toBe('Masculino');
    expect(formatBiologicalSexLabel('FEMALE')).toBe('Femenino');
    expect(formatBiologicalSexLabel('OTHER_NORMALIZED')).toBe('Normalizado');
  });

  it('calcula fin de ciclo a +2 meses y progreso de rutina (HU 5.2)', () => {
    expect(addMonthsIsoDate('2026-12-04', 2)).toBe('2027-02-04');
    const progress = calculateRoutineCycleProgress('2026-12-01', '2027-02-01', '2027-01-01');
    expect(progress.isExpired).toBe(false);
    expect(progress.progressPercent).toBe(50);
    expect(progress.daysRemaining).toBe(31);
    expect(formatMuscleLabel('CHEST')).toBe('Pecho');
  });

  it('calcula multiplicadores MH, MD, volumen por serie/repetición y XP estimada (HU 5.3)', () => {
    expect(calculateHabitMultiplier(true)).toBe(1.1);
    expect(calculateHabitMultiplier(false)).toBe(1.0);
    expect(calculateDensityMultiplier(60)).toBe(1.15);
    expect(calculateDensityMultiplier(90)).toBe(1.05);
    expect(calculateDensityMultiplier(150)).toBe(0.95);

    expect(calculateSetVolumeKg({ reps: 10, weightKg: 60, isCompleted: true })).toBe(600);
    expect(
      calculateSetVolumeKg({ reps: 4, weightKg: 60, repWeights: [65, 65, 60, 55], isCompleted: true })
    ).toBe(245);
    expect(calculateSetVolumeKg({ reps: 10, weightKg: 60, isCompleted: false })).toBe(0);

    expect(calculateEstimatedXp(1000, 1.0, true, 60)).toBe(Math.round(1000 * 1.0 * 1.1 * 1.15));
  });
});
