import { apiFetch } from '../../lib/api';
import type { PlayerRow } from '../../types/player';

export interface UpdateShipInput {
  idCuenta?: string;
  nombre?: string;
  nivelMapa?: number;
  fullCanones?: boolean;
  fullMastiles?: boolean;
  fullCubiertasOro?: boolean;
  fullCubiertasPerlas?: boolean;
}

export function fetchPlayers() {
  return apiFetch<PlayerRow[]>('/players');
}

export function updateShip(id: string, data: UpdateShipInput) {
  return apiFetch<PlayerRow>(`/ships/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
