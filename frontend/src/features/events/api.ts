import { apiFetch } from '../../lib/api';

export interface Design {
  id: string;
  eventId: string;
  nombre: string;
  imagenUrl: string | null;
}

export type EventEstado = 'PROXIMAMENTE' | 'EN_CURSO' | 'FINALIZADO';

export interface EventRow {
  id: string;
  nombre: string;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EventEstado;
  designs: Design[];
}

export interface CreateEventInput {
  nombre: string;
  fechaInicio: string;
  fechaFin?: string;
}

export interface CreateDesignInput {
  nombre: string;
  imagen?: File;
}

export function fetchEvents(incluirFinalizados = false) {
  return apiFetch<EventRow[]>(
    `/events${incluirFinalizados ? '?incluirFinalizados=true' : ''}`,
  );
}

export function createEvent(data: CreateEventInput) {
  return apiFetch<EventRow>('/events', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateEvent(id: string, data: CreateEventInput) {
  return apiFetch<EventRow>(`/events/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function createDesign(eventId: string, data: CreateDesignInput) {
  const formData = new FormData();
  formData.append('nombre', data.nombre);
  if (data.imagen) {
    formData.append('imagen', data.imagen);
  }

  return apiFetch<Design>(`/events/${eventId}/designs`, {
    method: 'POST',
    body: formData,
  });
}

export interface UpdateDesignInput {
  nombre: string;
  imagen?: File;
}

export function updateDesign(id: string, data: UpdateDesignInput) {
  const formData = new FormData();
  formData.append('nombre', data.nombre);
  if (data.imagen) {
    formData.append('imagen', data.imagen);
  }

  return apiFetch<Design>(`/designs/${id}`, {
    method: 'PATCH',
    body: formData,
  });
}

export function deleteDesign(id: string) {
  return apiFetch<void>(`/designs/${id}`, {
    method: 'DELETE',
  });
}

export interface PendingPlayer {
  shipId: string;
  userId: string;
  nombreBarco: string;
  nivelMapa: number;
}

export function markDesignWinners(designId: string, shipIds: string[]) {
  return apiFetch<{ ganadoresMarcados: number }>(
    `/designs/${designId}/winners`,
    {
      method: 'POST',
      body: JSON.stringify({ shipIds }),
    },
  );
}

export function fetchDesignPending(designId: string) {
  return apiFetch<PendingPlayer[]>(`/designs/${designId}/pending`);
}

export interface DesignWinnerRow {
  shipId: string;
  userId: string;
  nombreBarco: string;
}

export function fetchDesignWinners(designId: string) {
  return apiFetch<DesignWinnerRow[]>(`/designs/${designId}/winners`);
}

export interface DesignQueueEntryRow {
  shipId: string;
  userId: string;
  nombreBarco: string;
}

export function fetchDesignQueue(designId: string) {
  return apiFetch<DesignQueueEntryRow[]>(`/designs/${designId}/queue`);
}

export function setDesignQueue(designId: string, shipIds: string[]) {
  return apiFetch<{ enCola: number }>(`/designs/${designId}/queue`, {
    method: 'POST',
    body: JSON.stringify({ shipIds }),
  });
}

export function resolveDesignTurn(designId: string, gano: boolean) {
  return apiFetch<{ shipId: string; userId: string; gano: boolean }>(
    `/designs/${designId}/queue/turno`,
    {
      method: 'PATCH',
      body: JSON.stringify({ gano }),
    },
  );
}

export function removeFromDesignQueue(designId: string, shipId: string) {
  return apiFetch<void>(`/designs/${designId}/queue/${shipId}`, {
    method: 'DELETE',
  });
}

export function joinDesignQueue(designId: string, shipId: string) {
  return apiFetch<void>(`/designs/${designId}/queue/join`, {
    method: 'POST',
    body: JSON.stringify({ shipId }),
  });
}

export function leaveDesignQueue(designId: string, shipId: string) {
  return removeFromDesignQueue(designId, shipId);
}

export function createWinClaim(designId: string, shipId: string) {
  return apiFetch<{ id: string; estado: string }>(
    `/designs/${designId}/winners/claim`,
    {
      method: 'POST',
      body: JSON.stringify({ shipId }),
    },
  );
}

export interface WinClaimRow {
  claimId: string;
  shipId: string;
  userId: string;
  nombreBarco: string;
}

export function fetchWinClaims(designId: string) {
  return apiFetch<WinClaimRow[]>(`/designs/${designId}/winners/claims`);
}

export function resolveWinClaim(
  designId: string,
  claimId: string,
  input: { aprobar: boolean; motivoRechazo?: string },
) {
  return apiFetch<{ estado: string }>(
    `/designs/${designId}/winners/claims/${claimId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
}
