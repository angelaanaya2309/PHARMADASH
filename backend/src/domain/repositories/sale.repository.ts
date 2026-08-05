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
  /**
   * Crea la venta + detalles, descuenta `Inventario.stock` por cada línea y registra la
   * auditoría ("CREAR_VENTA"), todo en una sola transacción Prisma (RN-02, RN-04). Si el stock
   * de alguna línea es insuficiente, lanza `InsufficientStockError` y no persiste nada.
   */
  createWithDetails(data: CreateVentaInput): Promise<VentaConDetalles>;
  findById(id: string): Promise<VentaConDetalles | null>;
  /** Transición de estado simple, sin efectos secundarios sobre inventario (uso: confirmar). */
  updateEstado(id: string, estado: EstadoVenta): Promise<Venta>;
  /**
   * Anula la venta, restituye el stock de cada línea a `Inventario` y registra la auditoría
   * ("ANULAR_VENTA", con `motivo` en el detalle), todo en una sola transacción (ajuste #7).
   * Lanza `InvalidStateError` si la venta ya está ANULADA.
   */
  voidWithStockRestore(id: string, usuarioId: string, motivo: string): Promise<Venta>;
  findMany(filter: ListSalesFilter): Promise<VentaConDetalles[]>;
}
