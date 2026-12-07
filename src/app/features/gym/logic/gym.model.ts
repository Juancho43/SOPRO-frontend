export type BiologicalSex = 'MALE' | 'FEMALE' | 'OTHER_NORMALIZED';

export type MuscleGroup =
  | 'CHEST'
  | 'BACK'
  | 'SHOULDERS'
  | 'BICEPS'
  | 'TRICEPS'
  | 'FOREARMS'
  | 'CORE'
  | 'QUADS'
  | 'HAMSTRINGS'
  | 'GLUTES'
  | 'CALVES';

export interface MuscleCatalogItem {
  key: MuscleGroup;
  label: string;
  region: 'FRONT' | 'BACK';
  quickExercises: readonly string[];
}

export const MUSCLE_CATALOG: readonly MuscleCatalogItem[] = [
  {
    key: 'CHEST',
    label: 'Pecho',
    region: 'FRONT',
    quickExercises: ['Press de Banca Plano', 'Press Inclinado con Mancuernas', 'Aperturas en Polea'],
  },
  {
    key: 'SHOULDERS',
    label: 'Hombros',
    region: 'FRONT',
    quickExercises: ['Press Militar', 'Elevaciones Laterales', 'Pájaros Posteriores'],
  },
  {
    key: 'BICEPS',
    label: 'Bíceps',
    region: 'FRONT',
    quickExercises: ['Curl con Barra', 'Curl Martillo', 'Curl Inclinado'],
  },
  {
    key: 'FOREARMS',
    label: 'Antebrazos',
    region: 'FRONT',
    quickExercises: ['Curl de Muñeca', 'Paseo del Granjero'],
  },
  {
    key: 'CORE',
    label: 'Abdomen y Core',
    region: 'FRONT',
    quickExercises: ['Crunch en Polea', 'Elevación de Piernas', 'Plancha Abdominal'],
  },
  {
    key: 'QUADS',
    label: 'Cuádriceps',
    region: 'FRONT',
    quickExercises: ['Sentadilla Libre', 'Prensa 45°', 'Sillón de Cuádriceps'],
  },
  {
    key: 'BACK',
    label: 'Espalda',
    region: 'BACK',
    quickExercises: ['Dominadas', 'Jalón al Pecho', 'Remo con Barra'],
  },
  {
    key: 'TRICEPS',
    label: 'Tríceps',
    region: 'BACK',
    quickExercises: ['Extensión en Polea', 'Press Francés', 'Fondos en Paralelas'],
  },
  {
    key: 'GLUTES',
    label: 'Glúteos',
    region: 'BACK',
    quickExercises: ['Hip Thrust', 'Zancadas Búlgaras', 'Patada en Polea'],
  },
  {
    key: 'HAMSTRINGS',
    label: 'Isquiotibiales',
    region: 'BACK',
    quickExercises: ['Peso Muerto Rumano', 'Camilla Femoral', 'Curl Nórdico'],
  },
  {
    key: 'CALVES',
    label: 'Gemelos',
    region: 'BACK',
    quickExercises: ['Elevación de Talones de Pie', 'Gemelos Sentado'],
  },
];

export const WEEKDAY_OPTIONS: readonly { value: number | null; label: string }[] = [
  { value: null, label: 'Rotativo' },
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 7, label: 'Domingo' },
];

// --- HU 5.1: Biometría ---

export interface BiometricProfile {
  configured: boolean;
  userId: string;
  heightCm: number;
  weightKg: number;
  age: number;
  biologicalSex: BiologicalSex;
  bodyFatPercentage?: number | null;
  effectiveBodyFatPercentage: number;
  leanBodyMassKg: number;
  currentMb: number;
  updatedAt?: string;
}

export interface UpsertBiometricDto {
  heightCm: number;
  weightKg: number;
  age: number;
  biologicalSex: BiologicalSex;
  bodyFatPercentage?: number | null;
}

export interface BiometricUpdateResponse extends BiometricProfile {
  message: string;
}

export interface BiometricLog {
  id: string;
  userId: string;
  heightCm: number;
  weightKg: number;
  age: number;
  biologicalSex: BiologicalSex;
  bodyFatPercentage?: number | null;
  leanBodyMassKg: number;
  calculatedMb: number;
  recordedAt: string;
}

export interface BiometricHistoryResponse {
  history: BiometricLog[];
}

export interface BiometricPreview {
  effectiveBodyFat: number;
  isBodyFatEstimated: boolean;
  leanBodyMassKg: number;
  fatMassKg: number;
  bmi: number;
  calculatedMb: number;
}

// --- HU 5.2: Rutinas de 2 Meses por Días ---

export interface RoutineExercise {
  id?: string;
  routineDayId?: string;
  name: string;
  targetMuscle: MuscleGroup;
  secondaryMuscle?: MuscleGroup | null;
  order: number;
  targetSets: number;
  targetReps: string;
  targetWeightKg?: number | null;
  restSeconds: number;
}

export interface RoutineDay {
  id?: string;
  routineId?: string;
  dayNumber: number;
  name: string;
  weekday?: number | null;
  notes: string;
  exercises: RoutineExercise[];
}

export interface WorkoutRoutine {
  id: string;
  userId: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  isActive: boolean;
  days: RoutineDay[];
  coveredMuscles: MuscleGroup[];
  totalExercises: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertRoutineDto {
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  durationMonths: number;
  isActive: boolean;
  days: RoutineDay[];
}

export interface RoutinesListResponse {
  routines: WorkoutRoutine[];
}

// --- HU 5.3: Sesiones de Entrenamiento ---

export type SessionStatus = 'IN_PROGRESS' | 'COMPLETED';

export interface WorkoutSet {
  id?: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  repWeights?: number[];
  isCompleted: boolean;
  setVolumeKg?: number;
}

export interface WorkoutExerciseLog {
  id?: string;
  routineExerciseId?: string | null;
  exerciseName: string;
  targetMuscle: MuscleGroup;
  order: number;
  sets: WorkoutSet[];
  totalVolume: number;
  xpGained?: number;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  routineId?: string | null;
  routineDayId?: string | null;
  routineName: string;
  dayName: string;
  date: string;
  durationMinutes: number;
  avgRestSeconds: number;
  creatineTaken: boolean;
  appliedMb: number;
  appliedMh: number;
  appliedMd: number;
  totalVolumeKg: number;
  totalXpGained: number;
  exercises: WorkoutExerciseLog[];
  status: SessionStatus;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StartSessionDto {
  routineId?: string | null;
  routineDayId?: string | null;
  date?: string;
  avgRestSeconds?: number;
  creatineTaken?: boolean;
}

export interface UpdateSessionDto {
  durationMinutes: number;
  avgRestSeconds: number;
  creatineTaken: boolean;
  exercises: {
    routineExerciseId?: string | null;
    exerciseName: string;
    targetMuscle: MuscleGroup;
    order: number;
    sets: {
      setNumber: number;
      reps: number;
      weightKg: number;
      repWeights?: number[];
      isCompleted: boolean;
    }[];
  }[];
}

export interface CompleteSessionResponse extends WorkoutSession {
  message: string;
  xpSummary?: SessionXpSummary | null;
}

// --- HU 5.4: Progreso Muscular y Niveles ---

export interface MuscleState {
  muscleGroup: MuscleGroup;
  label: string;
  level: number;
  currentXp: number;
  xpForNextLevel: number;
  percentageProgress: number;
  totalXpAllTime: number;
  lastTrainedAt?: string | null;
  isGlowing: boolean;
}

export interface BodyProgressStatus {
  totalBodyLevel: number;
  totalBodyXp: number;
  bodyCurrentLevelXp: number;
  bodyXpForNextLevel: number;
  bodyPercentageProgress: number;
  glowingMusclesCount: number;
  completedSessionsCount: number;
  muscles: MuscleState[];
}

export interface LevelUpEvent {
  muscleGroup: MuscleGroup;
  label: string;
  newLevel: number;
  title: string;
}

export interface SessionXpSummary {
  sessionId: string;
  totalXpGained: number;
  breakdown: {
    muscleGroup: MuscleGroup;
    label: string;
    xpAdded: number;
    oldLevel: number;
    newLevel: number;
    leveledUp: boolean;
  }[];
  levelUpEvents: LevelUpEvent[];
}

export interface SessionsListResponse {
  sessions: WorkoutSession[];
}
