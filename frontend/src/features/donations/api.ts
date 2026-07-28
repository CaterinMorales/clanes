import { apiFetch } from '../../lib/api';
import type {
  Donation,
  DonationRow,
  DonationType,
  DonationStatus,
  Moneda,
  MyDonationRow,
} from '../../types/donation';

export interface CreateDonationInput {
  shipId: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
  tipo: DonationType;
}

export function createDonation(data: CreateDonationInput) {
  return apiFetch<Donation>('/donations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export interface CreateDonationRequestInput {
  shipId?: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
  evidencia: File;
}

export function createDonationRequest(data: CreateDonationRequestInput) {
  const formData = new FormData();
  if (data.shipId) formData.append('shipId', data.shipId);
  formData.append('monto', String(data.monto));
  formData.append('moneda', data.moneda);
  formData.append('motivo', data.motivo);
  formData.append('evidencia', data.evidencia);

  return apiFetch<Donation>('/donations/request', {
    method: 'POST',
    body: formData,
  });
}

export interface DonationFilters {
  tipo?: DonationType;
  estado?: DonationStatus;
}

export function fetchDonations(filters: DonationFilters = {}) {
  const params = new URLSearchParams();
  if (filters.tipo) params.set('tipo', filters.tipo);
  if (filters.estado) params.set('estado', filters.estado);
  const query = params.toString();

  return apiFetch<DonationRow[]>(`/donations${query ? `?${query}` : ''}`);
}

export function fetchPendingDonations() {
  return apiFetch<DonationRow[]>('/donations/pending');
}

export function fetchMyDonations() {
  return apiFetch<MyDonationRow[]>('/donations/me');
}

export function approveDonation(id: string) {
  return apiFetch<Donation>(`/donations/${id}/approve`, { method: 'PATCH' });
}

export function rejectDonation(id: string, motivoRechazo: string) {
  return apiFetch<Donation>(`/donations/${id}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ motivoRechazo }),
  });
}

export interface UpdateDonationInput {
  shipId: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
}

export function updateDonation(id: string, data: UpdateDonationInput) {
  return apiFetch<Donation>(`/donations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function attachDonationEvidence(id: string, evidencia: File) {
  const formData = new FormData();
  formData.append('evidencia', evidencia);

  return apiFetch<Donation>(`/donations/${id}/evidencia`, {
    method: 'PATCH',
    body: formData,
  });
}
