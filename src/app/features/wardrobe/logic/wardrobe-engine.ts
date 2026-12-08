import { environment } from '../../../../environments/environment';
import {
  Garment,
  GarmentCategory,
  GarmentSeason,
  GarmentStatus,
  GroupedOutfitSlots,
  Outfit,
  OutfitItem,
  SizeProfile,
} from './wardrobe.model';

export interface GarmentFilterCriteria {
  query?: string;
  category?: GarmentCategory | 'all';
  season?: GarmentSeason | 'all';
  color?: string;
  status?: GarmentStatus | 'all';
  onlyCompatibleSize?: boolean;
  sizeProfile?: SizeProfile | null;
}

export function isGarmentSizeCompatible(
  garment: Garment,
  profile: SizeProfile | null | undefined
): boolean {
  if (!profile) return true;
  const gSize = (garment.size ?? '').trim().toLowerCase();
  if (!gSize) return false;
  let target = '';
  if (garment.category === 'top') target = (profile.top_size ?? '').trim().toLowerCase();
  else if (garment.category === 'bottom') target = (profile.bottom_size ?? '').trim().toLowerCase();
  else if (garment.category === 'footwear') target = (profile.footwear_size ?? '').trim().toLowerCase();
  else return true; // Accesorios suelen ser talle único
  if (!target) return false;
  return gSize === target;
}

export function filterGarments(
  garments: readonly Garment[],
  criteria: GarmentFilterCriteria
): Garment[] {
  const query = (criteria.query ?? '').trim().toLowerCase();
  const color = (criteria.color ?? '').trim().toLowerCase();
  const category = criteria.category ?? 'all';
  const season = criteria.season ?? 'all';
  const status = criteria.status ?? 'all';
  const onlyCompatibleSize = !!criteria.onlyCompatibleSize;

  return garments.filter((g) => {
    if (category !== 'all' && g.category !== category) {
      return false;
    }
    if (season !== 'all' && g.season !== season && g.season !== 'all_year') {
      return false;
    }
    if (status !== 'all' && g.status !== status) {
      return false;
    }
    if (onlyCompatibleSize && !isGarmentSizeCompatible(g, criteria.sizeProfile)) {
      return false;
    }
    if (color && !g.color_name.toLowerCase().includes(color)) {
      return false;
    }
    if (query) {
      const haystack = `${g.name} ${g.color_name} ${g.size ?? ''} ${g.notes ?? ''}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function groupOutfitItemsByZone(items: readonly OutfitItem[]): GroupedOutfitSlots {
  const sorted = [...items].sort((a, b) => a.layer_order - b.layer_order);
  const grouped: GroupedOutfitSlots = {
    top: [],
    bottom: null,
    accessories: [],
    footwear: null,
  };

  for (const item of sorted) {
    const cat = item.garment?.category;
    if (!cat) continue;
    switch (cat) {
      case 'top':
        grouped.top.push(item);
        break;
      case 'bottom':
        if (!grouped.bottom) grouped.bottom = item;
        break;
      case 'accessories':
        grouped.accessories.push(item);
        break;
      case 'footwear':
        if (!grouped.footwear) grouped.footwear = item;
        break;
    }
  }

  return grouped;
}

export function countGarmentsByCategory(
  garments: readonly Garment[]
): Record<GarmentCategory, number> {
  const counts: Record<GarmentCategory, number> = {
    top: 0,
    bottom: 0,
    accessories: 0,
    footwear: 0,
  };
  for (const g of garments) {
    if (g.category in counts) {
      counts[g.category]++;
    }
  }
  return counts;
}

export interface SmartCombineOptions {
  season?: GarmentSeason | 'all';
  previousIds?: readonly string[];
  rng?: () => number;
}

/**
 * Genera una combinación inteligente usando únicamente prendas con estado `available` (nunca `laundry`).
 * - Arriba (`top`): 1 prenda (o 2 capas en invierno/otoño si hay al menos 2 disponibles).
 * - Medio: 1 Pantalón + 1 Calzón.
 * - Abajo: 1 Zapas + 1 Medias.
 * - Accesorios: opcionalmente 1 accesorio si hay disponibles.
 */
export function generateSmartCombination(
  garments: readonly Garment[],
  options: SmartCombineOptions = {}
): Garment[] {
  const rng = options.rng ?? Math.random;
  const season = options.season ?? 'all';
  const previousSet = new Set(options.previousIds ?? []);

  const available = garments.filter((g) => {
    if (g.status !== 'available') return false;
    if (season !== 'all' && g.season !== season && g.season !== 'all_year') return false;
    return true;
  });

  const pickOne = (pool: Garment[], excludeIds?: Set<string>): Garment | null => {
    const candidates = excludeIds ? pool.filter((g) => !excludeIds.has(g.id)) : pool;
    if (candidates.length === 0) return null;
    const fresh = candidates.filter((g) => !previousSet.has(g.id));
    const list = fresh.length > 0 ? fresh : candidates;
    const idx = Math.floor(rng() * list.length);
    return list[Math.min(idx, list.length - 1)] ?? null;
  };

  const byCat = (cat: GarmentCategory): Garment[] => available.filter((g) => g.category === cat);
  const picked: Garment[] = [];

  // Arriba (1 o 2 capas en frío si existen múltiples prendas disponibles)
  const tops = byCat('top');
  const firstTop = pickOne(tops);
  if (firstTop) {
    picked.push(firstTop);
    const shouldLayer = (season === 'winter' || season === 'autumn') && tops.length >= 2;
    if (shouldLayer) {
      const secondTop = pickOne(tops, new Set([firstTop.id]));
      if (secondTop) {
        picked.push(secondTop);
      }
    }
  }

  // Abajo
  const bottom = pickOne(byCat('bottom'));
  if (bottom) picked.push(bottom);

  // Calzados
  const footwear = pickOne(byCat('footwear'));
  if (footwear) picked.push(footwear);

  // Accesorios (opcional)
  const accessory = pickOne(byCat('accessories'));
  if (accessory) picked.push(accessory);

  return picked;
}

export function outfitHasLaundryGarments(outfit: Outfit | null | undefined): boolean {
  if (!outfit?.items?.length) return false;
  return outfit.items.some((item) => item.garment?.status === 'laundry');
}

export function outfitHasWishlistGarments(outfit: Outfit | null | undefined): boolean {
  if (!outfit?.items?.length) return false;
  return outfit.items.some((item) => item.garment?.status === 'wishlist');
}

export function outfitWishlistTotal(outfit: Outfit | null | undefined): number {
  if (!outfit?.items?.length) return 0;
  return outfit.items.reduce((sum, item) => {
    if (item.garment?.status === 'wishlist') {
      return sum + (item.garment.price || 0);
    }
    return sum;
  }, 0);
}

export interface OutfitFilterCriteria {
  query?: string;
  category?: GarmentCategory | 'all';
}

export function filterOutfits(
  outfits: readonly Outfit[],
  criteria: OutfitFilterCriteria
): Outfit[] {
  const query = (criteria.query ?? '').trim().toLowerCase();
  const category = criteria.category ?? 'all';

  return outfits.filter((outfit) => {
    if (category !== 'all') {
      const hasCategory = outfit.items.some((item) => item.garment?.category === category);
      if (!hasCategory) return false;
    }
    if (query) {
      const nameMatch = outfit.name.toLowerCase().includes(query);
      const garmentMatch = outfit.items.some((item) =>
        (item.garment?.name ?? '').toLowerCase().includes(query)
      );
      if (!nameMatch && !garmentMatch) return false;
    }
    return true;
  });
}

export function resolveGarmentImageUrl(rawUrl: string | null | undefined): string {
  const url = (rawUrl ?? '').trim();
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/api/')) {
    const apiBase = environment.apiUrl.replace(/\/$/, '');
    if (apiBase === '/api') {
      return url;
    }
    return `${apiBase}${url.slice('/api'.length)}`;
  }
  return url;
}

export interface WeekDaySlot {
  dateStr: string;
  dayShort: string;
  dayName: string;
  dayNum: number;
  monthShort: string;
  isToday: boolean;
}

const DAY_SHORTS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTH_SHORTS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getMondayOfWeek(anchorDate: Date | string): string {
  const d = typeof anchorDate === 'string' ? parseLocalDate(anchorDate) : new Date(anchorDate);
  const weekday = d.getDay(); // 0=Dom..6=Sab
  const offset = weekday === 0 ? -6 : 1 - weekday;
  d.setDate(d.getDate() + offset);
  return formatLocalDate(d);
}

export function shiftDateDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

export function getWeekDays(mondayDateStr: string, todayStr = formatLocalDate(new Date())): WeekDaySlot[] {
  const monday = parseLocalDate(mondayDateStr);
  const days: WeekDaySlot[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const dateStr = formatLocalDate(cur);
    days.push({
      dateStr,
      dayShort: DAY_SHORTS[cur.getDay()],
      dayName: DAY_NAMES[cur.getDay()],
      dayNum: cur.getDate(),
      monthShort: MONTH_SHORTS[cur.getMonth()],
      isToday: dateStr === todayStr,
    });
  }
  return days;
}
