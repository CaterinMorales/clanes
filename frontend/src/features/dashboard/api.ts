import { apiFetch } from '../../lib/api';
import type { DashboardResumen } from '../../types/dashboard';

export interface DashboardFilters {
  desde?: string;
  hasta?: string;
}

export function fetchDashboardResumen(filters: DashboardFilters = {}) {
  const params = new URLSearchParams();
  if (filters.desde) params.set('desde', filters.desde);
  if (filters.hasta) params.set('hasta', filters.hasta);
  const query = params.toString();

  return apiFetch<DashboardResumen>(
    `/dashboard/resumen${query ? `?${query}` : ''}`,
  );
}
