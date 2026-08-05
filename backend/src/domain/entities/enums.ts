export const Rol = {
  ADMINISTRADOR: 'ADMINISTRADOR',
  CAJERO: 'CAJERO',
} as const;
export type Rol = (typeof Rol)[keyof typeof Rol];

export const Categoria = {
  GENERICO: 'GENERICO',
  ANTIBIOTICO: 'ANTIBIOTICO',
  CADENA_FRIO: 'CADENA_FRIO',
} as const;
export type Categoria = (typeof Categoria)[keyof typeof Categoria];

export const EstadoMedicamento = {
  ACTIVO: 'ACTIVO',
  AGOTADO: 'AGOTADO',
  DESCONTINUADO: 'DESCONTINUADO',
} as const;
export type EstadoMedicamento = (typeof EstadoMedicamento)[keyof typeof EstadoMedicamento];

export const EstadoVenta = {
  PENDIENTE: 'PENDIENTE',
  CONFIRMADA: 'CONFIRMADA',
  ANULADA: 'ANULADA',
} as const;
export type EstadoVenta = (typeof EstadoVenta)[keyof typeof EstadoVenta];
