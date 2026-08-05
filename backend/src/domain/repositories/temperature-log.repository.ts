import { RegistroTemperatura } from '../entities';

export interface ITemperatureLogRepository {
  create(medicamentoId: string, temperatura: number): Promise<RegistroTemperatura>;
  findLastByMedicamento(medicamentoId: string): Promise<RegistroTemperatura | null>;
  findAllByMedicamento(medicamentoId: string): Promise<RegistroTemperatura[]>;
}
