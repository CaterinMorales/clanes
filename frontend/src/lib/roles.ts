import type { Role } from '../types/user';

export function isAdminOrAbove(rol?: Role): boolean {
  return rol === 'ADMIN' || rol === 'SUPER_ADMIN';
}

export function isSuperAdmin(rol?: Role): boolean {
  return rol === 'SUPER_ADMIN';
}
