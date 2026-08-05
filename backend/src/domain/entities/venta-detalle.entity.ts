export interface VentaDetalle {
  id: string;
  ventaId: string;
  medicamentoId: string;
  cantidad: number;
  precioUnitario: number;
  impuestoPorcentaje: number;
  impuestoValor: number;
}
