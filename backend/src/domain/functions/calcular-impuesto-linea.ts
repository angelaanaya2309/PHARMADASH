import { round2 } from '../../shared/utils/money.util';

export interface ResultadoCalculoLinea {
  subtotalLinea: number;
  impuestoValor: number;
}

/** Calcula el subtotal y el impuesto (en pesos) de una línea de venta. RN-04, ajuste #5. */
export function calcularImpuestoLinea(
  precioUnitario: number,
  cantidad: number,
  porcentajeImpuesto: number,
): ResultadoCalculoLinea {
  const subtotalLinea = round2(precioUnitario * cantidad);
  const impuestoValor = round2(subtotalLinea * (porcentajeImpuesto / 100));
  return { subtotalLinea, impuestoValor };
}
