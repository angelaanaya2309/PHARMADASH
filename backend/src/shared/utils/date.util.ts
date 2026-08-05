/**
 * Diferencia en días completos entre `fecha1` y `fecha2` (fecha1 - fecha2), normalizando
 * ambas fechas a medianoche UTC para que la hora del día no afecte el resultado.
 * Positivo si fecha1 es posterior a fecha2, negativo si es anterior, 0 si es el mismo día.
 */
export function diffInDays(fecha1: Date, fecha2: Date): number {
  const MS_POR_DIA = 24 * 60 * 60 * 1000;
  const utc1 = Date.UTC(fecha1.getFullYear(), fecha1.getMonth(), fecha1.getDate());
  const utc2 = Date.UTC(fecha2.getFullYear(), fecha2.getMonth(), fecha2.getDate());
  return Math.round((utc1 - utc2) / MS_POR_DIA);
}
