import { Rol } from './enums';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
  activo: boolean;
}

export type UsuarioSinPassword = Omit<Usuario, 'password'>;
