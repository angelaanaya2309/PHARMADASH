import { prisma } from '../prisma/prisma-client';
import { toConfiguracionAlerta } from '../prisma/mappers';
import { Categoria, ConfiguracionAlerta } from '../../domain/entities';
import { IAlertConfigRepository, UpdateConfiguracionAlertaInput } from '../../domain/repositories';

export class PrismaAlertConfigRepository implements IAlertConfigRepository {
  async findByCategoria(categoria: Categoria): Promise<ConfiguracionAlerta | null> {
    const row = await prisma.configuracionAlerta.findUnique({ where: { categoria } });
    return row ? toConfiguracionAlerta(row) : null;
  }

  async findAll(): Promise<ConfiguracionAlerta[]> {
    const rows = await prisma.configuracionAlerta.findMany({ orderBy: { categoria: 'asc' } });
    return rows.map(toConfiguracionAlerta);
  }

  async update(
    categoria: Categoria,
    data: UpdateConfiguracionAlertaInput,
  ): Promise<ConfiguracionAlerta> {
    const row = await prisma.configuracionAlerta.update({
      where: { categoria },
      data: {
        ...(data.stockCritico !== undefined && { stockCritico: data.stockCritico }),
        ...(data.diasVencimientoProximo !== undefined && {
          diasVencimientoProximo: data.diasVencimientoProximo,
        }),
        ...(data.temperaturaMin !== undefined && { temperaturaMin: data.temperaturaMin }),
        ...(data.temperaturaMax !== undefined && { temperaturaMax: data.temperaturaMax }),
      },
    });
    return toConfiguracionAlerta(row);
  }
}
