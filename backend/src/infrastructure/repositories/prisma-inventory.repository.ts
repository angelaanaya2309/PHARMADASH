import { prisma } from '../prisma/prisma-client';
import { toInventario } from '../prisma/mappers';
import { Inventario } from '../../domain/entities';
import { IInventoryRepository } from '../../domain/repositories';
import { InvalidStateError } from '../../shared/errors';

export class PrismaInventoryRepository implements IInventoryRepository {
  async findByMedicamentoId(medicamentoId: string): Promise<Inventario | null> {
    const row = await prisma.inventario.findUnique({ where: { medicamentoId } });
    return row ? toInventario(row) : null;
  }

  async create(medicamentoId: string, stockInicial: number): Promise<Inventario> {
    const row = await prisma.inventario.create({
      data: { medicamentoId, stock: stockInicial },
    });
    return toInventario(row);
  }

  async adjustStock(medicamentoId: string, delta: number): Promise<Inventario> {
    return prisma.$transaction(async (tx) => {
      const actual = await tx.inventario.findUniqueOrThrow({ where: { medicamentoId } });
      const nuevoStock = actual.stock + delta;
      if (nuevoStock < 0) {
        throw new InvalidStateError('El ajuste dejaría el stock en un valor negativo');
      }
      const row = await tx.inventario.update({
        where: { medicamentoId },
        data: { stock: nuevoStock },
      });
      return toInventario(row);
    });
  }
}
