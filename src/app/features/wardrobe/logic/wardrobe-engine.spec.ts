import { describe, expect, it } from 'vitest';
import {
  countGarmentsByCategory,
  filterGarments,
  generateSmartCombination,
  getMondayOfWeek,
  getWeekDays,
  groupOutfitItemsByZone,
  outfitHasLaundryGarments,
} from './wardrobe-engine';
import { Garment, Outfit } from './wardrobe.model';

function makeGarment(overrides: Partial<Garment>): Garment {
  return {
    id: overrides.id ?? 'g-1',
    user_id: 'u-1',
    name: overrides.name ?? 'Prenda',
    category: overrides.category ?? 'top',
    color_name: overrides.color_name ?? 'Negro',
    color_hex: overrides.color_hex ?? '#111827',
    season: overrides.season ?? 'all_year',
    status: overrides.status ?? 'available',
    image_url: overrides.image_url ?? '',
    notes: overrides.notes ?? '',
    created_at: '2026-12-07T00:00:00Z',
    updated_at: '2026-12-07T00:00:00Z',
  };
}

describe('wardrobe-engine', () => {
  const sampleGarments: Garment[] = [
    makeGarment({ id: 't1', name: 'Musculosa Blanca', category: 'top', color_name: 'Blanco', season: 'summer' }),
    makeGarment({ id: 't2', name: 'Camisa Oxford', category: 'top', color_name: 'Celeste', season: 'all_year' }),
    makeGarment({ id: 't3', name: 'Campera Invierno', category: 'top', color_name: 'Negro', season: 'winter' }),
    makeGarment({ id: 't4', name: 'Buzo Sucio', category: 'top', color_name: 'Gris', season: 'winter', status: 'laundry' }),
    makeGarment({ id: 'p1', name: 'Jean Azul', category: 'pants', color_name: 'Azul marino', season: 'all_year' }),
    makeGarment({ id: 'u1', name: 'Boxer Negro', category: 'underwear', color_name: 'Negro', season: 'all_year' }),
    makeGarment({ id: 's1', name: 'Zapas Blancas', category: 'shoes', color_name: 'Blanco', season: 'all_year' }),
    makeGarment({ id: 'k1', name: 'Medias Largas', category: 'socks', color_name: 'Blanco', season: 'all_year' }),
    makeGarment({ id: 'a1', name: 'Reloj Clásico', category: 'accessories', color_name: 'Marrón', season: 'all_year' }),
  ];

  it('filtra prendas por categoría, temporada, búsqueda y estado de lavado', () => {
    expect(filterGarments(sampleGarments, { category: 'top', status: 'available' })).toHaveLength(3);
    expect(filterGarments(sampleGarments, { status: 'laundry' }).map((g) => g.id)).toEqual(['t4']);
    expect(filterGarments(sampleGarments, { query: 'oxford' }).map((g) => g.id)).toEqual(['t2']);
    expect(filterGarments(sampleGarments, { category: 'top', season: 'winter', status: 'available' }).map((g) => g.id)).toEqual([
      't2',
      't3',
    ]);
  });

  it('agrupa capas en Arriba, Medio (pantalones + calzones), Abajo (zapas + medias) y Accesorios', () => {
    const grouped = groupOutfitItemsByZone([
      { garment_id: 't2', layer_order: 1, garment: sampleGarments[1] },
      { garment_id: 't1', layer_order: 0, garment: sampleGarments[0] },
      { garment_id: 'p1', layer_order: 2, garment: sampleGarments[4] },
      { garment_id: 'u1', layer_order: 3, garment: sampleGarments[5] },
      { garment_id: 's1', layer_order: 4, garment: sampleGarments[6] },
      { garment_id: 'k1', layer_order: 5, garment: sampleGarments[7] },
      { garment_id: 'a1', layer_order: 6, garment: sampleGarments[8] },
    ]);

    expect(grouped.top.map((i) => i.garment_id)).toEqual(['t1', 't2']);
    expect(grouped.pants?.garment_id).toBe('p1');
    expect(grouped.underwear?.garment_id).toBe('u1');
    expect(grouped.shoes?.garment_id).toBe('s1');
    expect(grouped.socks?.garment_id).toBe('k1');
    expect(grouped.accessories.map((i) => i.garment_id)).toEqual(['a1']);
  });

  it('generateSmartCombination excluye siempre prendas en lavado y soporta capas en invierno', () => {
    const combo = generateSmartCombination(sampleGarments, {
      season: 'winter',
      rng: () => 0,
    });

    expect(combo.some((g) => g.status === 'laundry')).toBe(false);
    expect(combo.filter((g) => g.category === 'top').length).toBe(2);
    expect(combo.filter((g) => g.category === 'pants').length).toBe(1);
    expect(combo.filter((g) => g.category === 'underwear').length).toBe(1);
    expect(combo.filter((g) => g.category === 'shoes').length).toBe(1);
    expect(combo.filter((g) => g.category === 'socks').length).toBe(1);
    expect(combo.filter((g) => g.category === 'accessories').length).toBe(1);
  });

  it('detecta prendas en lavado dentro de un outfit y cuenta categorías', () => {
    const counts = countGarmentsByCategory(sampleGarments);
    expect(counts.top).toBe(4);
    expect(counts.pants).toBe(1);
    expect(counts.underwear).toBe(1);
    expect(counts.shoes).toBe(1);
    expect(counts.socks).toBe(1);
    expect(counts.accessories).toBe(1);

    const dirtyOutfit: Outfit = {
      id: 'o1',
      user_id: 'u1',
      name: 'Buzo',
      season: 'winter',
      notes: '',
      items: [{ garment_id: 't4', layer_order: 0, garment: sampleGarments[3] }],
      created_at: '',
      updated_at: '',
    };
    expect(outfitHasLaundryGarments(dirtyOutfit)).toBe(true);
  });

  it('calcula correctamente lunes de semana y los 7 días calendario', () => {
    // 2026-12-07 es Lunes
    expect(getMondayOfWeek('2026-12-10')).toBe('2026-12-07');
    const week = getWeekDays('2026-12-07', '2026-12-07');
    expect(week).toHaveLength(7);
    expect(week[0].dateStr).toBe('2026-12-07');
    expect(week[0].dayShort).toBe('Lun');
    expect(week[0].isToday).toBe(true);
    expect(week[6].dateStr).toBe('2026-12-13');
    expect(week[6].dayShort).toBe('Dom');
  });
});
