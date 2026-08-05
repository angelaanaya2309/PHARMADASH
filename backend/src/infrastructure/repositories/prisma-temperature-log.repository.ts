import { prisma } from '../prisma/prisma-client';
import { toRegistroTemperatura } from '../prisma/mappers';
import { RegistroTemperatura } from '../../domain/entities';
import { ITemperatureLogRepository } from '../../domain/repositories';

export class PrismaTemperatureLogRepository implements ITemperatureLogRepository {
  async create(medicamentoId: string, temperatura: number): Promise<RegistroTemperatura> {
    const row = await prisma.registroTemperatura.create({
      data: { medicamentoId, temperatura },
    });
    return toRegistroTemperatura(row);
  }

  async findLastByMedicamento(medicamentoId: string): Promise<RegistroTemperatura | null> {
    const row = await prisma.registroTemperatura.findFirst({
      where: { medicamentoId },
      orderBy: { fechaRegistro: 'desc' },
    });
    return row ? toRegistroTemperatura(row) : null;
  }

  async findAllByMedicamento(medicamentoId: string): Promise<RegistroTemperatura[]> {
    const rows = await prisma.registroTemperatura.findMany({
      where: { medicamentoId },
      orderBy: { fechaRegistro: 'desc' },
    });
    return rows.map(toRegistroTemperatura);
  }
}
