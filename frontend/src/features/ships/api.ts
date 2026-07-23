import { apiFetch } from '../../lib/api';
import type { Ship } from '../../types/ship';

export interface CreateShipInput {
  idCuenta: string;
  nombre: string;
}

export function createShips(ships: CreateShipInput[]) {
  return apiFetch<Ship[]>('/ships', {
    method: 'POST',
    body: JSON.stringify({ ships }),
  });
}
