/**
 * Devuelve una fecha local en formato YYYY-MM-DD sin el desfasaje UTC de toISOString().
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Suma o resta días a una fecha local y retorna YYYY-MM-DD.
 */
export function addLocalDays(baseDate: Date | string, deltaDays: number): string {
  let d: Date;
  if (typeof baseDate === 'string') {
    const [y, m, day] = baseDate.split('-').map(Number);
    d = new Date(y, (m || 1) - 1, (day || 1) + deltaDays);
  } else {
    d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + deltaDays);
  }
  return getLocalDateString(d);
}
