import { apiFetch } from '../../lib/api';

export interface CreateFineInput {
  monto: number;
  moneda: string;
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
