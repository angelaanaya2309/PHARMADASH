export interface Inventario {
  id: string;
  medicamentoId: string;
  stock: number;
  stockReservado: number;
  ubicacion: string | null;
  updatedAt: Date;
}
