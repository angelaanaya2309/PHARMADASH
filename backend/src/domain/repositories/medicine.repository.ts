import { Categoria, EstadoMedicamento, Medicamento, MedicamentoConAlertas } from '../entities';

export interface ListMedicinesFilter {
  page: number;
  pageSize: number;
  search?: string;
  categoria?: Categoria;
  /** Filtra por un estado exacto. Si se omite, se aplica la regla de `incluirDescontinuados`. */
  estado?: EstadoMedicamento;
  /**
   * Cuando `estado` no se especifica, controla si se incluyen los medicamentos DESCONTINUADO.
   * Por defecto (false/omitido) el listado los excluye (ajuste #1 del plan). ADMIN puede pedir
   * verlos explícitamente pasando `true`.
   */
  incluirDescontinuados?: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateMedicamentoInput {
  sku: string;
  nombre: string;
  categoria: Categoria;
  laboratorioId: string;
  precioBase: number;
  fechaVencimiento: Date;
  imagenUrl: string;
  stockInicial: number;
}

export type UpdateMedicamentoInput = Partial<Omit<CreateMedicamentoInput, 'sku' | 'stockInicial'>>;

export interface IMedicineRepository {
  findManyPaginated(filter: ListMedicinesFilter): Promise<PaginatedResult<MedicamentoConAlertas>>;
  findById(id: string): Promise<Medicamento | null>;
  findBySku(sku: string): Promise<Medicamento | null>;
  create(data: CreateMedicamentoInput): Promise<Medicamento>;
  update(id: string, data: UpdateMedicamentoInput): Promise<Medicamento>;
  updateEstado(id: string, estado: EstadoMedicamento): Promise<Medicamento>;
}
