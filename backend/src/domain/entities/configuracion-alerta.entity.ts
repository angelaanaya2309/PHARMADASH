import { Categoria } from './enums';

export interface ConfiguracionAlerta {
  id: string;
  categoria: Categoria;
  stockCritico: number;
  diasVencimientoProximo: number;
  temperaturaMin: number | null;
  temperaturaMax: number | null;
  updatedAt: Date;
}
