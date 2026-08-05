import { Categoria, ConfiguracionAlerta } from '../entities';

export interface UpdateConfiguracionAlertaInput {
  stockCritico?: number;
  diasVencimientoProximo?: number;
  temperaturaMin?: number | null;
  temperaturaMax?: number | null;
}

export interface IAlertConfigRepository {
  findByCategoria(categoria: Categoria): Promise<ConfiguracionAlerta | null>;
  findAll(): Promise<ConfiguracionAlerta[]>;
  update(categoria: Categoria, data: UpdateConfiguracionAlertaInput): Promise<ConfiguracionAlerta>;
}
