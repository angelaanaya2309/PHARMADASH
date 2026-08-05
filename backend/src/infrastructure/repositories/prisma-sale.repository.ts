import { prisma } from '../prisma/prisma-client';
import { toVenta, toVentaDetalle } from '../prisma/mappers';
import { EstadoVenta, Venta, VentaConDetalles } from '../../domain/entities';
import { CreateVentaInput, ISaleRepository, ListSalesFilter } from '../../domain/repositories';
import { InsufficientStockError, InvalidStateError, NotFoundError } from '../../shared/errors';

export class PrismaSaleRepository implements ISaleRepository {
  async createWithDetails(data: CreateVentaInput): Promise<VentaConDetalles> {
    return prisma.$transaction(async (tx) => {
      for (const detalle of data.detalles) {
        const resultado = await tx.inventario.updateMany({
          where: { medicamentoId: detalle.medicamentoId, stock: { gte: detalle.cantidad } },
          data: { stock: { decrement: detalle.cantidad } },
        });
        if (resultado.count === 0) {
          const medicamento = await tx.medicamento.findUnique({
            where: { id: detalle.medicamentoId },
          });
          throw new InsufficientStockError(medicamento?.nombre ?? detalle.medicamentoId);
        }
      }

      const ventaRow = await tx.venta.create({
        data: {
          usuarioId: data.usuarioId,
          subtotal: data.subtotal,
          impuestoTotal: data.impuestoTotal,
          totalFinal: data.totalFinal,
          detalles: {
            create: data.detalles.map((d) => ({
              medicamentoId: d.medicamentoId,
              cantidad: d.cantidad,
              precioUnitario: d.precioUnitario,
              impuestoPorcentaje: d.impuestoPorcentaje,
              impuestoValor: d.impuestoValor,
            })),
          },
        },
        include: { detalles: true },
      });

      await tx.auditoria.create({
        data: {
          usuarioId: data.usuarioId,
          accion: 'CREAR_VENTA',
          entidad: 'Venta',
          entidadId: ventaRow.id,
          detalle: { totalFinal: data.totalFinal, lineas: data.detalles.length },
        },
      });

      return {
        ...toVenta(ventaRow),
        detalles: ventaRow.detalles.map(toVentaDetalle),
      };
    });
  }

  async findById(id: string): Promise<VentaConDetalles | null> {
    const row = await prisma.venta.findUnique({ where: { id }, include: { detalles: true } });
    if (!row) return null;
    return { ...toVenta(row), detalles: row.detalles.map(toVentaDetalle) };
  }

  async updateEstado(id: string, estado: EstadoVenta): Promise<Venta> {
    const row = await prisma.venta.update({ where: { id }, data: { estado } });
    return toVenta(row);
  }

  async voidWithStockRestore(id: string, usuarioId: string, motivo: string): Promise<Venta> {
    return prisma.$transaction(async (tx) => {
      const venta = await tx.venta.findUnique({ where: { id }, include: { detalles: true } });
      if (!venta) {
        throw new NotFoundError('Venta', id);
      }
      if (venta.estado === 'ANULADA') {
        throw new InvalidStateError('La venta ya está anulada');
      }

      for (const detalle of venta.detalles) {
        await tx.inventario.update({
          where: { medicamentoId: detalle.medicamentoId },
          data: { stock: { increment: detalle.cantidad } },
        });
      }

      const row = await tx.venta.update({ where: { id }, data: { estado: 'ANULADA' } });

      await tx.auditoria.create({
        data: {
          usuarioId,
          accion: 'ANULAR_VENTA',
          entidad: 'Venta',
          entidadId: id,
          detalle: { motivo },
        },
      });

      return toVenta(row);
    });
  }

  async findMany(filter: ListSalesFilter): Promise<VentaConDetalles[]> {
    const rows = await prisma.venta.findMany({
      where: { ...(filter.estado !== undefined && { estado: filter.estado }) },
      include: { detalles: true },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => ({ ...toVenta(row), detalles: row.detalles.map(toVentaDetalle) }));
  }
}
