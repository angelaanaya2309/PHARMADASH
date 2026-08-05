/** Redondea un valor monetario a 2 decimales evitando errores de precisión de punto flotante. */
export function round2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}
