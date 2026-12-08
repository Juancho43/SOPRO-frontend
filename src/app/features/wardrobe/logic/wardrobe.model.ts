export type GarmentCategory = 'top' | 'bottom' | 'accessories' | 'footwear';

export type GarmentSeason = 'summer' | 'autumn' | 'winter' | 'spring' | 'all_year';
export type GarmentStatus = 'available' | 'laundry' | 'wishlist';
export type ScheduleStatus = 'planned' | 'worn';
export type BodyZone = 'top' | 'bottom' | 'accessories' | 'footwear';

export interface GarmentCategoryMeta {
  id: GarmentCategory;
  label: string;
  shortLabel: string;
  icon: string;
  zone: BodyZone;
  allowsMultiple: boolean;
  placeholder: string;
}

export const WARDROBE_CATEGORIES: readonly GarmentCategoryMeta[] = [
  {
    id: 'top',
    label: 'Arriba',
    shortLabel: 'Arriba',
    icon: 'checkroom',
    zone: 'top',
    allowsMultiple: true,
    placeholder: 'Ej: Chomba, Remera blanca, Camisa Oxford, Buzo, Campera...',
  },
  {
    id: 'bottom',
    label: 'Abajo',
    shortLabel: 'Abajo',
    icon: 'styler',
    zone: 'bottom',
    allowsMultiple: false,
    placeholder: 'Ej: Jean azul oscuro, Chino beige, Short, Jogger...',
  },
  {
    id: 'accessories',
    label: 'Accesorios',
    shortLabel: 'Accesorios',
    icon: 'watch',
    zone: 'accessories',
    allowsMultiple: true,
    placeholder: 'Ej: Reloj cuero, Gorra negra, Lentes de sol, Cinturón...',
  },
  {
    id: 'footwear',
    label: 'Calzados',
    shortLabel: 'Calzados',
    icon: 'steps',
    zone: 'footwear',
    allowsMultiple: false,
    placeholder: 'Ej: Zapas blancas urbanas, Borcegos negros, Zapatos...',
  },
];

export const WARDROBE_CATEGORY_MAP: Record<GarmentCategory, GarmentCategoryMeta> =
  WARDROBE_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<GarmentCategory, GarmentCategoryMeta>
  );

export interface SeasonMeta {
  id: GarmentSeason;
  label: string;
  icon: string;
}

export const WARDROBE_SEASONS: readonly SeasonMeta[] = [
  { id: 'all_year', label: 'Todo el año', icon: 'all_inclusive' },
  { id: 'summer', label: 'Verano', icon: 'light_mode' },
  { id: 'autumn', label: 'Otoño', icon: 'eco' },
  { id: 'winter', label: 'Invierno', icon: 'ac_unit' },
  { id: 'spring', label: 'Primavera', icon: 'local_florist' },
];

export const WARDROBE_SEASON_LABELS: Record<GarmentSeason, string> = {
  all_year: 'Todo el año',
  summer: 'Verano',
  autumn: 'Otoño',
  winter: 'Invierno',
  spring: 'Primavera',
};

export interface ColorPreset {
  name: string;
  hex: string;
}

export const WARDROBE_COLOR_PRESETS: readonly ColorPreset[] = [
  { name: 'Negro', hex: '#111827' },
  { name: 'Blanco', hex: '#F8FAFC' },
  { name: 'Gris carbón', hex: '#4B5563' },
  { name: 'Gris claro', hex: '#CBD5E1' },
  { name: 'Azul marino', hex: '#1E3A5F' },
  { name: 'Celeste', hex: '#60A5FA' },
  { name: 'Beige', hex: '#D6C4A8' },
  { name: 'Marrón', hex: '#7C4A2D' },
  { name: 'Verde oliva', hex: '#4D6B45' },
  { name: 'Bordó', hex: '#7F1D1D' },
  { name: 'Rojo', hex: '#DC2626' },
  { name: 'Mostaza', hex: '#CA8A04' },
];

export interface Garment {
  id: string;
  user_id: string;
  name: string;
  category: GarmentCategory;
  color_name: string;
  color_hex: string;
  season: GarmentSeason;
  status: GarmentStatus;
  size: string;
  image_url: string;
  purchase_url: string;
  price: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface UpsertGarmentDto {
  name: string;
  category: GarmentCategory;
  color_name: string;
  color_hex: string;
  season: GarmentSeason;
  status?: GarmentStatus;
  size?: string;
  image_url: string;
  purchase_url?: string;
  price?: number;
  notes?: string;
}

export interface OutfitItem {
  garment_id: string;
  layer_order: number;
  garment?: Garment;
}

export interface Outfit {
  id: string;
  user_id: string;
  name: string;
  season: GarmentSeason;
  notes: string;
  items: OutfitItem[];
  created_at: string;
  updated_at: string;
}

export interface UpsertOutfitDto {
  name: string;
  season: GarmentSeason;
  notes?: string;
  items: { garment_id: string; layer_order: number }[];
}

export interface OutfitSchedule {
  id: string;
  user_id: string;
  planned_date: string;
  outfit_id: string;
  outfit?: Outfit;
  status: ScheduleStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface UpsertScheduleDto {
  outfit_id: string;
  status?: ScheduleStatus;
  notes?: string;
}

export interface WardrobeSummary {
  total_garments: number;
  available_garments: number;
  laundry_garments: number;
  wishlist_garments: number;
  total_outfits: number;
  planned_days_count: number;
  category_counts: Record<string, number>;
  today_date: string;
  today_schedule: OutfitSchedule | null;
}

export interface GarmentsListResponse {
  garments: Garment[];
}

export interface OutfitsListResponse {
  outfits: Outfit[];
}

export interface SchedulesListResponse {
  from: string;
  to: string;
  schedules: OutfitSchedule[];
}

export interface TodayScheduleResponse {
  date: string;
  schedule: OutfitSchedule | null;
}

export interface UploadImageResponse {
  image_url: string;
}

export interface SizeProfile {
  user_id: string;
  configured: boolean;
  top_size: string;
  bottom_size: string;
  footwear_size: string;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  foot_length_cm: number | null;
  fit_notes: string;
  updated_at: string;
}

export interface UpsertSizeProfileDto {
  top_size: string;
  bottom_size: string;
  footwear_size: string;
  chest_cm?: number | null;
  waist_cm?: number | null;
  hips_cm?: number | null;
  foot_length_cm?: number | null;
  fit_notes?: string;
}

export const STANDARD_TOP_SIZES: readonly string[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export interface GroupedOutfitSlots {
  top: OutfitItem[];
  bottom: OutfitItem | null;
  accessories: OutfitItem[];
  footwear: OutfitItem | null;
}
