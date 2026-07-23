import { apiFetch } from '../../lib/api';
import type { User } from '../../types/user';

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
