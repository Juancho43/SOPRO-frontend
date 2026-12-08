import { describe, expect, it } from 'vitest';
import {
  countGarmentsByCategory,
  filterGarments,
  filterOutfits,
  generateSmartCombination,
  getMondayOfWeek,
  getWeekDays,
  groupOutfitItemsByZone,
  outfitHasLaundryGarments,
  outfitHasWishlistGarments,
  outfitWishlistTotal,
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
    size: overrides.size ?? '',
    image_url: overrides.image_url ?? '',
    purchase_url: overrides.purchase_url ?? '',
    price: overrides.price ?? 0,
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
    makeGarment({ id: 'b1', name: 'Jean Azul', category: 'bottom', color_name: 'Azul marino', season: 'all_year' }),
    makeGarment({ id: 'f1', name: 'Zapas Blancas', category: 'footwear', color_name: 'Blanco', season: 'all_year' }),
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

  it('agrupa capas en Arriba, Abajo, Calzados y Accesorios', () => {
    const grouped = groupOutfitItemsByZone([
      { garment_id: 't2', layer_order: 1, garment: sampleGarments[1] },
      { garment_id: 't1', layer_order: 0, garment: sampleGarments[0] },
      { garment_id: 'b1', layer_order: 2, garment: sampleGarments[4] },
      { garment_id: 'f1', layer_order: 3, garment: sampleGarments[5] },
      { garment_id: 'a1', layer_order: 4, garment: sampleGarments[6] },
    ]);

    expect(grouped.top.map((i) => i.garment_id)).toEqual(['t1', 't2']);
    expect(grouped.bottom?.garment_id).toBe('b1');
    expect(grouped.footwear?.garment_id).toBe('f1');
    expect(grouped.accessories.map((i) => i.garment_id)).toEqual(['a1']);
  });

  it('generateSmartCombination excluye siempre prendas en lavado y soporta capas en invierno', () => {
    const combo = generateSmartCombination(sampleGarments, {
      season: 'winter',
      rng: () => 0,
    });

    expect(combo.some((g) => g.status === 'laundry')).toBe(false);
    expect(combo.filter((g) => g.category === 'top').length).toBe(2);
    expect(combo.filter((g) => g.category === 'bottom').length).toBe(1);
    expect(combo.filter((g) => g.category === 'footwear').length).toBe(1);
    expect(combo.filter((g) => g.category === 'accessories').length).toBe(1);
  });

  it('detecta prendas en lavado dentro de un outfit y cuenta categorías', () => {
    const counts = countGarmentsByCategory(sampleGarments);
    expect(counts.top).toBe(4);
    expect(counts.bottom).toBe(1);
    expect(counts.footwear).toBe(1);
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

  it('filtra outfits por nombre, prenda y categoría (HU 6.4) y calcula costo de deseados (HU 6.5)', () => {
    const wishTop = makeGarment({
      id: 'w1',
      name: 'Bomber Deseada',
      category: 'top',
      status: 'wishlist',
      price: 55000,
      purchase_url: 'https://shop.test/bomber',
    });
    const outfits: Outfit[] = [
      {
        id: 'o1',
        user_id: 'u1',
        name: 'Formal Trabajo',
        season: 'all_year',
        notes: '',
        items: [
          { garment_id: 't2', layer_order: 0, garment: sampleGarments[1] },
          { garment_id: 'b1', layer_order: 1, garment: sampleGarments[4] },
        ],
        created_at: '',
        updated_at: '',
      },
      {
        id: 'o2',
        user_id: 'u1',
        name: 'Look Deseado',
        season: 'autumn',
        notes: '',
        items: [{ garment_id: 'w1', layer_order: 0, garment: wishTop }],
        created_at: '',
        updated_at: '',
      },
    ];

    expect(filterOutfits(outfits, { query: 'oxford' }).map((o) => o.id)).toEqual(['o1']);
    expect(filterOutfits(outfits, { category: 'bottom' }).map((o) => o.id)).toEqual(['o1']);
    expect(outfitHasWishlistGarments(outfits[1])).toBe(true);
    expect(outfitWishlistTotal(outfits[1])).toBe(55000);
  });

  it('filtra prendas compatibles según el perfil de talles del usuario (HU 6.3)', () => {
    const sizedGarments: Garment[] = [
      makeGarment({ id: 'g1', name: 'Remera L', category: 'top', size: 'L' }),
      makeGarment({ id: 'g2', name: 'Remera S', category: 'top', size: 'S' }),
      makeGarment({ id: 'g3', name: 'Jean 42', category: 'bottom', size: '42' }),
      makeGarment({ id: 'g4', name: 'Zapas 42', category: 'footwear', size: '42' }),
      makeGarment({ id: 'g5', name: 'Zapas 40', category: 'footwear', size: '40' }),
    ];
    const profile = {
      user_id: 'u1',
      configured: true,
      top_size: 'L',
      bottom_size: '42',
      footwear_size: '42',
      chest_cm: 100,
      waist_cm: 84,
      hips_cm: 98,
      foot_length_cm: 27,
      fit_notes: '',
      updated_at: '',
    };

    const compatible = filterGarments(sizedGarments, {
      onlyCompatibleSize: true,
      sizeProfile: profile,
    });
    expect(compatible.map((g) => g.id)).toEqual(['g1', 'g3', 'g4']);
  });
});
