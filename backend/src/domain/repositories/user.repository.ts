import { Usuario } from '../entities';

export interface IUserRepository {
  findByEmail(email: string): Promise<Usuario | null>;
  findById(id: string): Promise<Usuario | null>;
}
