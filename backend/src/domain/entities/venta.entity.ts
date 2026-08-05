import { EstadoVenta } from './enums';
import { VentaDetalle } from './venta-detalle.entity';

export interface Venta {
  id: string;
  usuarioId: string;
  estado: EstadoVenta;
  subtotal: number;
  impuestoTotal: number;
  totalFinal: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface VentaConDetalles extends Venta {
  detalles: VentaDetalle[];
}
