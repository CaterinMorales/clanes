import { apiFetch } from '../../lib/api';
import type {
  CreateDonationRuleResult,
  NivelCondicion,
} from '../../types/donationRule';
import type { Moneda } from '../../types/donation';

export interface CreateDonationRuleInput {
  monto: number;
  moneda: Moneda;
  motivo: string;
  condicion: NivelCondicion;
  nivel: number;
}

export function createDonationRule(data: CreateDonationRuleInput) {
  return apiFetch<CreateDonationRuleResult>('/donation-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
