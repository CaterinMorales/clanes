import { apiFetch } from '../../lib/api';
import type { Moneda } from '../../types/donation';

export interface ReturnSummaryRow {
  shipId: string;
  userId: string;
  barco: string;
  donadoOro: string;
  donadoPerlas: string;
  retornadoOro: string;
  retornadoPerlas: string;
  restanteOro: number;
  restantePerlas: number;
}

export interface CreateReturnInput {
  shipId: string;
  monto: number;
  moneda: Moneda;
}

export function fetchReturnsSummary() {
  return apiFetch<ReturnSummaryRow[]>('/returns/summary');
}

export function createReturn(data: CreateReturnInput) {
  return apiFetch<{ id: string }>('/returns', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
