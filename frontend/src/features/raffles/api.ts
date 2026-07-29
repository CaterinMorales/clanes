import { apiFetch } from '../../lib/api';
import type {
  RankingCriterio,
  Sorteo,
  SorteoGanadorRaw,
  SorteoParticipantesResponse,
  SorteoTipo,
  TicketCriterio,
} from '../../types/raffle';

export interface CreateSorteoPremioInput {
  nombre: string;
  descripcion?: string;
  imagenUrl?: string;
  orden: number;
  cantidadAlAgua: number;
}

export interface CreateSorteoReglaTicketInput {
  criterio: TicketCriterio;
  montoPorTicket: number;
  fechaDesde: string;
  fechaHasta: string;
}

export interface CreateSorteoCriterioRankingInput {
  criterio: RankingCriterio;
  fechaDesde: string;
  fechaHasta: string;
}

export interface CreateSorteoInput {
  titulo: string;
  descripcion: string;
  imagenUrl?: string;
  tipo: SorteoTipo;
  fechaInicio: string;
  incluirTodosLosBarcos?: boolean;
  participantesShipIds?: string[];
  premios: CreateSorteoPremioInput[];
  reglasTicket?: CreateSorteoReglaTicketInput[];
  criterioRanking?: CreateSorteoCriterioRankingInput;
}

export function fetchSorteos() {
  return apiFetch<Sorteo[]>('/sorteos');
}

/** Sorteos `PUBLICADO`/`EN_CURSO`, accesible para cualquier jugador aprobado. */
export function fetchSorteosPublicados() {
  return apiFetch<Sorteo[]>('/sorteos/publicados');
}

export function fetchSorteo(id: string) {
  return apiFetch<Sorteo>(`/sorteos/${id}`);
}

export function fetchSorteoParticipantes(id: string) {
  return apiFetch<SorteoParticipantesResponse>(`/sorteos/${id}/participantes`);
}

export function createSorteo(data: CreateSorteoInput) {
  return apiFetch<Sorteo>('/sorteos', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateSorteo(id: string, data: CreateSorteoInput) {
  return apiFetch<Sorteo>(`/sorteos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function publicarSorteo(id: string) {
  return apiFetch<Sorteo>(`/sorteos/${id}/publicar`, { method: 'POST' });
}

export function actualizarVisibilidadSorteo(id: string, visible: boolean) {
  return apiFetch<Sorteo>(`/sorteos/${id}/visibilidad`, {
    method: 'PATCH',
    body: JSON.stringify({ visible }),
  });
}

export function sortearPremio(sorteoId: string, premioId: string) {
  return apiFetch<SorteoGanadorRaw>(
    `/sorteos/${sorteoId}/premios/${premioId}/sortear`,
    { method: 'POST' },
  );
}

export function tirarAlAguaPremio(sorteoId: string, premioId: string) {
  return apiFetch<SorteoGanadorRaw>(
    `/sorteos/${sorteoId}/premios/${premioId}/tirar-al-agua`,
    { method: 'POST' },
  );
}

export function asignarPorRankingPremio(sorteoId: string, premioId: string) {
  return apiFetch<SorteoGanadorRaw>(
    `/sorteos/${sorteoId}/premios/${premioId}/asignar-por-ranking`,
    { method: 'POST' },
  );
}
