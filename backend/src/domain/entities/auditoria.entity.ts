export interface Auditoria {
  id: string;
  usuarioId: string;
  accion: string;
  entidad: string;
  entidadId: string;
  detalle: Record<string, unknown> | null;
  fecha: Date;
}

export interface RegistrarAuditoriaInput {
  usuarioId: string;
  accion: string;
  entidad: string;
  entidadId: string;
  detalle?: Record<string, unknown> | null;
}
