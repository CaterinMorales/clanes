import { apiFetch } from '../../lib/api';
import type { Donation, DonationType } from '../../types/donation';

export interface CreateDonationInput {
  userId: string;
  monto: number;
  moneda: string;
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
  monto: number;
  moneda: string;
  motivo: string;
  evidencia: File;
}

export function createDonationRequest(data: CreateDonationRequestInput) {
  const formData = new FormData();
  formData.append('monto', String(data.monto));
  formData.append('moneda', data.moneda);
  formData.append('motivo', data.motivo);
  formData.append('evidencia', data.evidencia);

  return apiFetch<Donation>('/donations/request', {
    method: 'POST',
    body: formData,
  });
}
