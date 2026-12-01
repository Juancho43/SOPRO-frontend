export interface Challenge {
  id: string;                  // UUID / ULID
  user_id?: string;            // ID del usuario propietario (backend snake_case)
  title: string;               // Título del reto (max: 120 caracteres)
  description: string;         // Descripción detallada del objetivo
  start_date: string;          // Formato ISO-8601 (YYYY-MM-DD)
  end_date: string;            // Formato ISO-8601 (YYYY-MM-DD)
  reward: string;              // Descripción de la recompensa final
  status: 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'ARCHIVED';
  created_at?: string;         // ISO Timestamp
  updated_at?: string;         // ISO Timestamp

  // Campos calculados devueltos por /api/v1/challenges/:id
  milestones?: Milestone[];
  total_milestones?: number;
  done_milestones?: number;
  progress_percent?: number;
  days_remaining?: number;
  total_days?: number;
  days_elapsed?: number;
}

export interface Milestone {
  id: string;                  // UUID / ULID
  challenge_id: string;        // FK al reto padre (backend snake_case)
  title: string;               // Nombre descriptivo del hito
  due_date: string;            // Formato ISO-8601 (YYYY-MM-DD)
  is_completed: boolean;       // Estado de completitud
  completed_at?: string;       // ISO Timestamp si se completó
  order_index?: number;        // Orden secuencial dentro del reto
  created_at?: string;
  updated_at?: string;
}

export interface CreateChallengeDto {
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  reward: string;
}

export interface UpdateChallengeDto {
  title?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  reward?: string;
}

export interface CreateMilestoneDto {
  title: string;
  due_date: string;
}
