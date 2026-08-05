import { Prisma } from '../../generated/prisma/client';
import { prisma } from '../prisma/prisma-client';
import { toMedicamento } from '../prisma/mappers';
import { Medicamento, MedicamentoConAlertas } from '../../domain/entities';
import {
  CreateMedicamentoInput,
  IMedicineRepository,
  ListMedicinesFilter,
  PaginatedResult,
  UpdateMedicamentoInput,
} from '../../domain/repositories';
import { ConflictError } from '../../shared/errors';
import { EstadoMedicamento } from '../../domain/entities';

interface FilaListado {
  id: string;
  sku: string;
  nombre: string;
  categoria: string;
  laboratorioId: string;
  precioBase: Prisma.Decimal;
  fechaVencimiento: Date;
  imagenUrl: string;
  estado: string;
  createdAt: Date;
  updatedAt: Date;
  laboratorioNombre: string;
  stock: number | null;
  esStockCritico: boolean;
  esVencimientoProximo: boolean;
}

export class PrismaMedicineRepository implements IMedicineRepository {
  async findManyPaginated(
    filter: ListMedicinesFilter,
  ): Promise<PaginatedResult<MedicamentoConAlertas>> {
    const condiciones: Prisma.Sql[] = [Prisma.sql`1=1`];

    if (filter.search) {
      condiciones.push(Prisma.sql`m.nombre ILIKE ${'%' + filter.search + '%'}`);
    }
    if (filter.categoria) {
      condiciones.push(Prisma.sql`m.categoria = ${filter.categoria}::"Categoria"`);
    }
    if (filter.estado) {
      condiciones.push(Prisma.sql`m.estado = ${filter.estado}::"EstadoMedicamento"`);
    } else if (!filter.incluirDescontinuados) {
      condiciones.push(Prisma.sql`m.estado != 'DESCONTINUADO'`);
    }

    const whereClause = Prisma.join(condiciones, ' AND ');
    const offset = (filter.page - 1) * filter.pageSize;

    const filas = await prisma.$queryRaw<FilaListado[]>`
      SELECT
        m.id,
        m.sku,
        m.nombre,
        m.categoria,
        m."laboratorioId",
        m."precioBase",
        m."fechaVencimiento",
        m."imagenUrl",
        m.estado,
        m."createdAt",
        m."updatedAt",
        l.nombre AS "laboratorioNombre",
        i.stock AS stock,
        (
          COALESCE(i.stock, 0) < ca."stockCritico"
          OR (
            m.categoria = 'CADENA_FRIO'
            AND ult.temperatura IS NOT NULL
            AND ca."temperaturaMin" IS NOT NULL
            AND ca."temperaturaMax" IS NOT NULL
            AND (ult.temperatura < ca."temperaturaMin" OR ult.temperatura > ca."temperaturaMax")
          )
        ) AS "esStockCritico",
        (
          m."fechaVencimiento"::date <= (CURRENT_DATE + (ca."diasVencimientoProximo" || ' days')::interval)::date
        ) AS "esVencimientoProximo"
      FROM "Medicamento" m
      JOIN "Laboratorio" l ON l.id = m."laboratorioId"
      LEFT JOIN "Inventario" i ON i."medicamentoId" = m.id
      JOIN "ConfiguracionAlerta" ca ON ca.categoria = m.categoria
      LEFT JOIN LATERAL (
        SELECT rt.temperatura
        FROM "RegistroTemperatura" rt
        WHERE rt."medicamentoId" = m.id
        ORDER BY rt."fechaRegistro" DESC
        LIMIT 1
      ) ult ON true
      WHERE ${whereClause}
      ORDER BY m.nombre ASC
      LIMIT ${filter.pageSize} OFFSET ${offset}
    `;

    const totalRows = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) AS count
      FROM "Medicamento" m
      JOIN "ConfiguracionAlerta" ca ON ca.categoria = m.categoria
      WHERE ${whereClause}
    `;

    const data: MedicamentoConAlertas[] = filas.map((fila) => ({
      id: fila.id,
      sku: fila.sku,
      nombre: fila.nombre,
      categoria: fila.categoria as Medicamento['categoria'],
      laboratorioId: fila.laboratorioId,
      precioBase: fila.precioBase.toNumber(),
      fechaVencimiento: fila.fechaVencimiento,
      imagenUrl: fila.imagenUrl,
      estado: fila.estado as EstadoMedicamento,
      createdAt: fila.createdAt,
      updatedAt: fila.updatedAt,
      laboratorio: { id: fila.laboratorioId, nombre: fila.laboratorioNombre },
      stock: fila.stock ?? 0,
      esStockCritico: fila.esStockCritico,
      esVencimientoProximo: fila.esVencimientoProximo,
    }));

    return {
      data,
      total: Number(totalRows[0]?.count ?? 0),
      page: filter.page,
      pageSize: filter.pageSize,
    };
  }

  async findById(id: string): Promise<Medicamento | null> {
    const row = await prisma.medicamento.findUnique({ where: { id } });
    return row ? toMedicamento(row) : null;
  }

  async findBySku(sku: string): Promise<Medicamento | null> {
    const row = await prisma.medicamento.findUnique({ where: { sku } });
    return row ? toMedicamento(row) : null;
  }

  async create(data: CreateMedicamentoInput): Promise<Medicamento> {
    try {
      const row = await prisma.medicamento.create({
        data: {
          sku: data.sku,
          nombre: data.nombre,
          categoria: data.categoria,
          laboratorioId: data.laboratorioId,
          precioBase: data.precioBase,
          fechaVencimiento: data.fechaVencimiento,
          imagenUrl: data.imagenUrl,
          inventario: { create: { stock: data.stockInicial } },
        },
      });
      return toMedicamento(row);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError(`Ya existe un medicamento con el SKU "${data.sku}"`);
      }
      throw error;
    }
  }

  async update(id: string, data: UpdateMedicamentoInput): Promise<Medicamento> {
    const row = await prisma.medicamento.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined && { nombre: data.nombre }),
        ...(data.categoria !== undefined && { categoria: data.categoria }),
        ...(data.laboratorioId !== undefined && { laboratorioId: data.laboratorioId }),
        ...(data.precioBase !== undefined && { precioBase: data.precioBase }),
        ...(data.fechaVencimiento !== undefined && { fechaVencimiento: data.fechaVencimiento }),
        ...(data.imagenUrl !== undefined && { imagenUrl: data.imagenUrl }),
      },
    });
    return toMedicamento(row);
  }

  async updateEstado(id: string, estado: EstadoMedicamento): Promise<Medicamento> {
    const row = await prisma.medicamento.update({ where: { id }, data: { estado } });
    return toMedicamento(row);
  }
}
