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
