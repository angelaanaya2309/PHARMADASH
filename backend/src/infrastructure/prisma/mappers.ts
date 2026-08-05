import type {
  Usuario as PrismaUsuario,
  Laboratorio as PrismaLaboratorio,
  Medicamento as PrismaMedicamento,
  Inventario as PrismaInventario,
  RegistroTemperatura as PrismaRegistroTemperatura,
  ConfiguracionAlerta as PrismaConfiguracionAlerta,
  Venta as PrismaVenta,
  VentaDetalle as PrismaVentaDetalle,
  Auditoria as PrismaAuditoria,
} from '../../generated/prisma/client';
import {
  Usuario,
  Laboratorio,
  Medicamento,
  Inventario,
  RegistroTemperatura,
  ConfiguracionAlerta,
  Venta,
  VentaDetalle,
  Auditoria,
} from '../../domain/entities';

/** Convierte un `Decimal` de Prisma (o número) a `number` plano para la capa de dominio. */
function decimalToNumber(valor: { toNumber(): number } | number): number {
  return typeof valor === 'number' ? valor : valor.toNumber();
}

export function toUsuario(row: PrismaUsuario): Usuario {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    password: row.password,
    rol: row.rol,
    activo: row.activo,
  };
}

export function toLaboratorio(row: PrismaLaboratorio): Laboratorio {
  return {
    id: row.id,
    nombre: row.nombre,
    pais: row.pais,
  };
}

export function toMedicamento(row: PrismaMedicamento): Medicamento {
  return {
    id: row.id,
    sku: row.sku,
    nombre: row.nombre,
    categoria: row.categoria,
    laboratorioId: row.laboratorioId,
    precioBase: decimalToNumber(row.precioBase),
    fechaVencimiento: row.fechaVencimiento,
    imagenUrl: row.imagenUrl,
    estado: row.estado,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toInventario(row: PrismaInventario): Inventario {
  return {
    id: row.id,
    medicamentoId: row.medicamentoId,
    stock: row.stock,
    stockReservado: row.stockReservado,
    ubicacion: row.ubicacion,
    updatedAt: row.updatedAt,
  };
}

export function toRegistroTemperatura(row: PrismaRegistroTemperatura): RegistroTemperatura {
  return {
    id: row.id,
    medicamentoId: row.medicamentoId,
    temperatura: row.temperatura,
    fechaRegistro: row.fechaRegistro,
  };
}

export function toConfiguracionAlerta(row: PrismaConfiguracionAlerta): ConfiguracionAlerta {
  return {
    id: row.id,
    categoria: row.categoria,
    stockCritico: row.stockCritico,
    diasVencimientoProximo: row.diasVencimientoProximo,
    temperaturaMin: row.temperaturaMin,
    temperaturaMax: row.temperaturaMax,
    updatedAt: row.updatedAt,
  };
}

export function toVenta(row: PrismaVenta): Venta {
  return {
    id: row.id,
    usuarioId: row.usuarioId,
    estado: row.estado,
    subtotal: decimalToNumber(row.subtotal),
    impuestoTotal: decimalToNumber(row.impuestoTotal),
    totalFinal: decimalToNumber(row.totalFinal),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toVentaDetalle(row: PrismaVentaDetalle): VentaDetalle {
  return {
    id: row.id,
    ventaId: row.ventaId,
    medicamentoId: row.medicamentoId,
    cantidad: row.cantidad,
    precioUnitario: decimalToNumber(row.precioUnitario),
    impuestoPorcentaje: decimalToNumber(row.impuestoPorcentaje),
    impuestoValor: decimalToNumber(row.impuestoValor),
  };
}

export function toAuditoria(row: PrismaAuditoria): Auditoria {
  return {
    id: row.id,
    usuarioId: row.usuarioId,
    accion: row.accion,
    entidad: row.entidad,
    entidadId: row.entidadId,
    detalle: row.detalle as Record<string, unknown> | null,
    fecha: row.fecha,
  };
}
