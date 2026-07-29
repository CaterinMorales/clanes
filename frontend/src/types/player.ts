import type { Role } from './user';

export interface PlayerRow {
  id: string;
  userId: string;
  idCuenta: string;
  nombreBarco: string;
  nivelMapa: number;
  fullCanones: boolean;
  fullMastiles: boolean;
  fullCubiertasOro: boolean;
  fullCubiertasPerlas: boolean;
  imagenUrl: string | null;
  estadoUsuario: 'APROBADO' | 'DESACTIVADO';
  rolUsuario: Role;
}
