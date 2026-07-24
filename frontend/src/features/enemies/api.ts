import { apiFetch } from '../../lib/api';

export interface Enemy {
  id: string;
  nombre: string;
  idJugador: string;
  clan: string;
  notas: string | null;
}

export interface CreateEnemyInput {
  nombre: string;
  idJugador: string;
  clan: string;
  notas?: string;
}

export interface UpdateEnemyInput {
  nombre?: string;
  idJugador?: string;
  clan?: string;
  notas?: string;
}

export function fetchEnemies() {
  return apiFetch<Enemy[]>('/enemies');
}

export function createEnemy(data: CreateEnemyInput) {
  return apiFetch<Enemy>('/enemies', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateEnemy(id: string, data: UpdateEnemyInput) {
  return apiFetch<Enemy>(`/enemies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteEnemy(id: string) {
  return apiFetch<Enemy>(`/enemies/${id}`, { method: 'DELETE' });
}
