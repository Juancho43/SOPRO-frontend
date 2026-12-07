import {
  BiologicalSex,
  BiometricPreview,
  MUSCLE_CATALOG,
  MuscleCatalogItem,
  MuscleGroup,
  WEEKDAY_OPTIONS,
  WorkoutSet,
} from './gym.model';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Replica en cliente el cálculo oficial del Multiplicador Biométrico (HU 5.1)
 * para mostrar previsualización instantánea antes de guardar en el servidor.
 */
export function calculateBiometricPreview(
  heightCm: number,
  weightKg: number,
  age: number,
  sex: BiologicalSex,
  bodyFatPercentage?: number | null
): BiometricPreview {
  let baselineWeight = 75.0;
  let refBodyFat = 15.0;
  let refHeightCm = 175.0;
  let defaultEstimatedBf = 18.0;

  if (sex === 'FEMALE') {
    baselineWeight = 62.0;
    refBodyFat = 23.0;
    refHeightCm = 163.0;
    defaultEstimatedBf = 25.0;
  } else if (sex === 'OTHER_NORMALIZED') {
    baselineWeight = 68.5;
    refBodyFat = 19.0;
    refHeightCm = 169.0;
    defaultEstimatedBf = 21.5;
  }

  const hasExplicitBf =
    typeof bodyFatPercentage === 'number' &&
    Number.isFinite(bodyFatPercentage) &&
    bodyFatPercentage >= 3 &&
    bodyFatPercentage <= 60;

  const effectiveBf = hasExplicitBf ? bodyFatPercentage! : defaultEstimatedBf;
  const safeWeight = weightKg > 0 ? weightKg : baselineWeight;
  const safeHeight = heightCm > 0 ? heightCm : refHeightCm;

  const lbm = safeWeight * (1 - effectiveBf / 100);
  const fatMass = Math.max(0, safeWeight - lbm);

  const leanRatio = (1 - effectiveBf / 100) / (1 - refBodyFat / 100);
  const heightFactor = safeHeight / refHeightCm;

  let ageFactor = 1.0;
  if (age > 35) {
    ageFactor += Math.min(0.15, (age - 35) * 0.004);
  }

  const adjustmentFactor = leanRatio * heightFactor * ageFactor;
  const rawMb = (baselineWeight / safeWeight) * adjustmentFactor;
  const clampedMb = Math.max(0.5, Math.min(2.0, rawMb));

  const heightMeters = safeHeight / 100;
  const bmi = heightMeters > 0 ? safeWeight / (heightMeters * heightMeters) : 0;

  return {
    effectiveBodyFat: round2(effectiveBf),
    isBodyFatEstimated: !hasExplicitBf,
    leanBodyMassKg: round2(lbm),
    fatMassKg: round2(fatMass),
    bmi: round2(bmi),
    calculatedMb: round2(clampedMb),
  };
}

export function formatBiologicalSexLabel(sex?: BiologicalSex | null): string {
  switch (sex) {
    case 'MALE':
      return 'Masculino';
    case 'FEMALE':
      return 'Femenino';
    case 'OTHER_NORMALIZED':
      return 'Normalizado';
    default:
      return 'Sin definir';
  }
}

// --- Helpers HU 5.2: Rutinas de 2 Meses y Catálogo Muscular ---

export function getMuscleInfo(muscle: MuscleGroup): MuscleCatalogItem {
  return (
    MUSCLE_CATALOG.find((item) => item.key === muscle) ?? {
      key: muscle,
      label: muscle,
      region: 'FRONT',
      quickExercises: [],
    }
  );
}

export function formatMuscleLabel(muscle: MuscleGroup): string {
  return getMuscleInfo(muscle).label;
}

export function formatWeekdayLabel(weekday?: number | null): string {
  if (!weekday) return 'Rotativo';
  return WEEKDAY_OPTIONS.find((w) => w.value === weekday)?.label ?? 'Rotativo';
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsIsoDate(startDateIso: string, months = 2): string {
  const parts = startDateIso.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return startDateIso;
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1 + months, parts[2]));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface CycleProgressInfo {
  daysRemaining: number;
  progressPercent: number;
  isExpired: boolean;
}

export function calculateRoutineCycleProgress(
  startDateIso: string,
  endDateIso: string,
  referenceIso = getTodayIsoDate()
): CycleProgressInfo {
  const startMs = Date.parse(`${startDateIso}T00:00:00Z`);
  const endMs = Date.parse(`${endDateIso}T00:00:00Z`);
  const nowMs = Date.parse(`${referenceIso}T00:00:00Z`);

  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return { daysRemaining: 60, progressPercent: 0, isExpired: false };
  }

  const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000));
  const elapsedDays = Math.round((nowMs - startMs) / 86400000);
  const remaining = Math.max(0, Math.round((endMs - nowMs) / 86400000));
  const pct = Math.max(0, Math.min(100, Math.round((elapsedDays / totalDays) * 100)));

  return {
    daysRemaining: remaining,
    progressPercent: pct,
    isExpired: nowMs > endMs,
  };
}

// --- Helpers HU 5.3: Multiplicadores MH, MD y Volumen de Entrenamiento ---

export function calculateHabitMultiplier(creatineTaken: boolean): number {
  return creatineTaken ? 1.1 : 1.0;
}

export function calculateDensityMultiplier(avgRestSeconds: number): number {
  if (avgRestSeconds <= 60) return 1.15;
  if (avgRestSeconds <= 120) return 1.05;
  return 0.95;
}

export function formatDensityLabel(avgRestSeconds: number): string {
  if (avgRestSeconds <= 60) return 'Alta intensidad';
  if (avgRestSeconds <= 120) return 'Hipertrofia estándar';
  return 'Descanso extendido';
}

export function calculateSetVolumeKg(set: Pick<WorkoutSet, 'reps' | 'weightKg' | 'repWeights' | 'isCompleted'>): number {
  if (!set.isCompleted) return 0;
  if (Array.isArray(set.repWeights) && set.repWeights.length > 0) {
    const sum = set.repWeights.reduce((acc, w) => acc + (Number(w) > 0 ? Number(w) : 0), 0);
    return round2(sum);
  }
  const reps = Number(set.reps) || 0;
  const weight = Number(set.weightKg) || 0;
  if (reps <= 0 || weight <= 0) return 0;
  return round2(reps * weight);
}

export function calculateEstimatedXp(
  volumeKg: number,
  mb: number,
  creatineTaken: boolean,
  avgRestSeconds: number
): number {
  if (volumeKg <= 0) return 0;
  const mh = calculateHabitMultiplier(creatineTaken);
  const md = calculateDensityMultiplier(avgRestSeconds);
  return Math.round(volumeKg * mb * mh * md);
}
