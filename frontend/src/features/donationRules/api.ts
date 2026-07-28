import { apiFetch } from '../../lib/api';
import type {
  CreateDonationRuleResult,
  DonationRuleSummary,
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

export function fetchDonationRules() {
  return apiFetch<DonationRuleSummary[]>('/donation-rules');
}

export function createDonationRule(data: CreateDonationRuleInput) {
  return apiFetch<CreateDonationRuleResult>('/donation-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function aplicarDonationRule(id: string, shipId: string) {
  return apiFetch(`/donation-rules/${id}/aplicar`, {
    method: 'POST',
    body: JSON.stringify({ shipId }),
  });
}
