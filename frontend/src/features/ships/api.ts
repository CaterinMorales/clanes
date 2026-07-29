import { apiFetch } from '../../lib/api';
import type { Ship, MyShip } from '../../types/ship';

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

export function fetchMyShips() {
  return apiFetch<MyShip[]>('/ships/me');
}

export interface UpdateMyShipInput {
  idCuenta?: string;
  nombre?: string;
}

export function updateMyShip(id: string, data: UpdateMyShipInput) {
  return apiFetch<Ship>(`/ships/${id}/mine`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteMyShip(id: string) {
  return apiFetch<void>(`/ships/${id}/mine`, {
    method: 'DELETE',
  });
}

export function uploadShipImage(id: string, imagen: File) {
  const formData = new FormData();
  formData.append('imagen', imagen);

  return apiFetch<MyShip>(`/ships/${id}/imagen`, {
    method: 'PATCH',
    body: formData,
  });
}
