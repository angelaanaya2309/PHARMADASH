import { Inventario } from '../entities';

export interface IInventoryRepository {
  findByMedicamentoId(medicamentoId: string): Promise<Inventario | null>;
  create(medicamentoId: string, stockInicial: number): Promise<Inventario>;
  /** Ajusta el stock en `delta` (positivo o negativo) de forma transaccional. */
  adjustStock(medicamentoId: string, delta: number): Promise<Inventario>;
}
