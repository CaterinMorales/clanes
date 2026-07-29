export interface Ship {
  id: string;
  userId: string;
  idCuenta: string;
  nombre: string;
  nivelMapa: number;
  fullCanones: boolean;
  fullMastiles: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MyShip {
  id: string;
  idCuenta: string;
  nombreBarco: string;
  nivelMapa: number;
  fullCanones: boolean;
  fullMastiles: boolean;
  fullCubiertasOro: boolean;
  fullCubiertasPerlas: boolean;
  imagenUrl: string | null;
}
