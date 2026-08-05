import { Prisma } from '../../generated/prisma/client';
import { prisma } from '../prisma/prisma-client';
import { toLaboratorio } from '../prisma/mappers';
import { Laboratorio } from '../../domain/entities';
import {
  CreateLaboratorioInput,
  ILaboratoryRepository,
  UpdateLaboratorioInput,
} from '../../domain/repositories';
import { ConflictError } from '../../shared/errors';

export class PrismaLaboratoryRepository implements ILaboratoryRepository {
  async findAll(): Promise<Laboratorio[]> {
    const rows = await prisma.laboratorio.findMany({ orderBy: { nombre: 'asc' } });
    return rows.map(toLaboratorio);
  }

  async findById(id: string): Promise<Laboratorio | null> {
    const row = await prisma.laboratorio.findUnique({ where: { id } });
    return row ? toLaboratorio(row) : null;
  }

  async findByNombre(nombre: string): Promise<Laboratorio | null> {
    const row = await prisma.laboratorio.findUnique({ where: { nombre } });
    return row ? toLaboratorio(row) : null;
  }

  async create(data: CreateLaboratorioInput): Promise<Laboratorio> {
    try {
      const row = await prisma.laboratorio.create({
        data: { nombre: data.nombre, pais: data.pais ?? null },
      });
      return toLaboratorio(row);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError(`Ya existe un laboratorio con el nombre "${data.nombre}"`);
      }
      throw error;
    }
  }

  async update(id: string, data: UpdateLaboratorioInput): Promise<Laboratorio> {
    const row = await prisma.laboratorio.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined && { nombre: data.nombre }),
        ...(data.pais !== undefined && { pais: data.pais }),
      },
    });
    return toLaboratorio(row);
  }
}
