import { apiFetch } from '../../lib/api';

export interface Design {
  id: string;
  eventId: string;
  nombre: string;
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
  return apiFetch<Design>(`/events/${eventId}/designs`, {
    method: 'POST',
    body: JSON.stringify(data),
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
