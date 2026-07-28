import { apiFetch } from '../../lib/api';
import type { Role, User } from '../../types/user';

export function fetchCurrentUser() {
  return apiFetch<User>('/auth/me');
}

export function fetchPendingUsers() {
  return apiFetch<User[]>('/users/pending');
}

export function approveUser(id: string) {
  return apiFetch<User>(`/users/${id}/approve`, { method: 'PATCH' });
}

export function rejectUser(id: string) {
  return apiFetch<User>(`/users/${id}/reject`, { method: 'PATCH' });
}

export function deactivateUser(id: string) {
  return apiFetch<User>(`/users/${id}/deactivate`, { method: 'PATCH' });
}

export function activateUser(id: string) {
  return apiFetch<User>(`/users/${id}/activate`, { method: 'PATCH' });
}

export function updateUserRole(id: string, rol: Role) {
  return apiFetch<User>(`/users/${id}/rol`, {
    method: 'PATCH',
    body: JSON.stringify({ rol }),
  });
}

export function markOnboardingVisto() {
  return apiFetch<User>('/users/me/onboarding', { method: 'PATCH' });
}
