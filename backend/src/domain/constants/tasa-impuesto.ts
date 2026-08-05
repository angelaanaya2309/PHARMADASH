import { Categoria } from '../entities';

/** Porcentaje de impuesto (no fracción, ej. 5 = 5%) aplicado por categoría de medicamento. RN-04. */
export const TASA_IMPUESTO: Record<Categoria, number> = {
  [Categoria.GENERICO]: 0,
  [Categoria.ANTIBIOTICO]: 5,
  [Categoria.CADENA_FRIO]: 10,
};
