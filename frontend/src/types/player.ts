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
  estadoUsuario: 'APROBADO' | 'DESACTIVADO';
}
