import { EstadoVenta, Venta, VentaConDetalles } from '../entities';

export interface CreateVentaDetalleInput {
  medicamentoId: string;
  cantidad: number;
  precioUnitario: number;
  impuestoPorcentaje: number;
  impuestoValor: number;
}

export interface CreateVentaInput {
  usuarioId: string;
  subtotal: number;
  impuestoTotal: number;
  totalFinal: number;
  detalles: CreateVentaDetalleInput[];
}

export interface ListSalesFilter {
  estado?: EstadoVenta;
}

export interface ISaleRepository {
  /** Crea la venta + detalles en una sola operación transaccional. */
  createWithDetails(data: CreateVentaInput): Promise<VentaConDetalles>;
  findById(id: string): Promise<VentaConDetalles | null>;
  updateEstado(id: string, estado: EstadoVenta): Promise<Venta>;
  findMany(filter: ListSalesFilter): Promise<VentaConDetalles[]>;
}
