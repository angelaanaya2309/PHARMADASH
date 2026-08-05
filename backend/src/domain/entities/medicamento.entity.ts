import { Categoria, EstadoMedicamento } from './enums';

export interface Medicamento {
  id: string;
  sku: string;
  nombre: string;
  categoria: Categoria;
  laboratorioId: string;
  precioBase: number;
  fechaVencimiento: Date;
  imagenUrl: string;
  estado: EstadoMedicamento;
  createdAt: Date;
  updatedAt: Date;
}

/** Medicamento enriquecido para listados, con alertas ya resueltas por el backend (ver plan sección 6). */
export interface MedicamentoConAlertas extends Medicamento {
  laboratorio: { id: string; nombre: string };
  stock: number;
  esStockCritico: boolean;
  esVencimientoProximo: boolean;
}
