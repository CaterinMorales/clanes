import { apiFetch } from '../../lib/api';
import type { Role } from '../../types/user';

export interface Permission {
  id: string;
  clave: string;
  etiqueta: string;
  descripcion: string | null;
  roles: Role[];
}

export function fetchPermissions() {
  return apiFetch<Permission[]>('/permissions');
}

export function setRolePermission(id: string, role: Role, habilitado: boolean) {
  return apiFetch<Permission>(`/permissions/${id}/roles`, {
    method: 'PATCH',
    body: JSON.stringify({ role, habilitado }),
  });
}
