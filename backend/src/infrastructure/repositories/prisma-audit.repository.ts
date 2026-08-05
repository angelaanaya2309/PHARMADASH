import { prisma } from '../prisma/prisma-client';
import { toAuditoria } from '../prisma/mappers';
import { Auditoria, RegistrarAuditoriaInput } from '../../domain/entities';
import { IAuditRepository, ListAuditFilter } from '../../domain/repositories';
import { Prisma } from '../../generated/prisma/client';

export class PrismaAuditRepository implements IAuditRepository {
  async log(entry: RegistrarAuditoriaInput): Promise<Auditoria> {
    const row = await prisma.auditoria.create({
      data: {
        usuarioId: entry.usuarioId,
        accion: entry.accion,
        entidad: entry.entidad,
        entidadId: entry.entidadId,
        detalle: (entry.detalle ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
    return toAuditoria(row);
  }

  async findMany(filter: ListAuditFilter): Promise<Auditoria[]> {
    const rows = await prisma.auditoria.findMany({
      where: {
        ...(filter.entidad !== undefined && { entidad: filter.entidad }),
        ...(filter.usuarioId !== undefined && { usuarioId: filter.usuarioId }),
        ...((filter.desde !== undefined || filter.hasta !== undefined) && {
          fecha: {
            ...(filter.desde !== undefined && { gte: filter.desde }),
            ...(filter.hasta !== undefined && { lte: filter.hasta }),
          },
        }),
      },
      orderBy: { fecha: 'desc' },
    });
    return rows.map(toAuditoria);
  }
}
