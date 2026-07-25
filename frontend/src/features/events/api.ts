import { apiFetch } from '../../lib/api';

export interface Design {
  id: string;
  eventId: string;
  nombre: string;
  imagenUrl: string | null;
}

export interface EventRow {
  id: string;
  nombre: string;
  fechaInicio: string;
  fechaFin: string | null;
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

export function fetchEvents() {
  return apiFetch<EventRow[]>('/events');
}

export function createEvent(data: CreateEventInput) {
  return apiFetch<EventRow>('/events', {
    method: 'POST',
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

export interface PendingPlayer {
  userId: string;
  nombreBarco: string;
  nivelMapa: number;
}

export function markDesignWinners(designId: string, userIds: string[]) {
  return apiFetch<{ ganadoresMarcados: number }>(
    `/designs/${designId}/winners`,
    {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    },
  );
}

export function fetchDesignPending(designId: string) {
  return apiFetch<PendingPlayer[]>(`/designs/${designId}/pending`);
}

export interface DesignWinnerRow {
  userId: string;
  nombreBarco: string;
}

export function fetchDesignWinners(designId: string) {
  return apiFetch<DesignWinnerRow[]>(`/designs/${designId}/winners`);
}
