import { apiFetch } from '../../lib/api';
import type { Moneda } from '../../types/donation';

export interface CreateFineInput {
  monto: number;
  moneda: Moneda;
  motivo: string;
  fechaLimite: string;
  paraTodos: boolean;
  userIds?: string[];
}

export interface CreateFineResult {
  multasGeneradas: number;
}

export function createFine(data: CreateFineInput) {
  return apiFetch<CreateFineResult>('/fines', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
