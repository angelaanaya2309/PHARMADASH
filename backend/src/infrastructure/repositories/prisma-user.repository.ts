import { prisma } from '../prisma/prisma-client';
import { toUsuario } from '../prisma/mappers';
import { Usuario } from '../../domain/entities';
import { IUserRepository } from '../../domain/repositories';

export class PrismaUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<Usuario | null> {
    const row = await prisma.usuario.findUnique({ where: { email } });
    return row ? toUsuario(row) : null;
  }

  async findById(id: string): Promise<Usuario | null> {
    const row = await prisma.usuario.findUnique({ where: { id } });
    return row ? toUsuario(row) : null;
  }
}
