import { Laboratorio } from '../entities';

export interface CreateLaboratorioInput {
  nombre: string;
  pais?: string | null;
}

export type UpdateLaboratorioInput = Partial<CreateLaboratorioInput>;

export interface ILaboratoryRepository {
  findAll(): Promise<Laboratorio[]>;
  findById(id: string): Promise<Laboratorio | null>;
  findByNombre(nombre: string): Promise<Laboratorio | null>;
  create(data: CreateLaboratorioInput): Promise<Laboratorio>;
  update(id: string, data: UpdateLaboratorioInput): Promise<Laboratorio>;
}
