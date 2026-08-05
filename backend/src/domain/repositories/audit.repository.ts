import { Auditoria, RegistrarAuditoriaInput } from '../entities';

export interface ListAuditFilter {
  entidad?: string;
  usuarioId?: string;
  desde?: Date;
  hasta?: Date;
}

export interface IAuditRepository {
  log(entry: RegistrarAuditoriaInput): Promise<Auditoria>;
  findMany(filter: ListAuditFilter): Promise<Auditoria[]>;
}
