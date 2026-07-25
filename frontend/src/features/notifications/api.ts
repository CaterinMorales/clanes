import { apiFetch } from '../../lib/api';
import type { NotificationRow } from '../../types/notification';

export function fetchNotifications(soloNoLeidas?: boolean) {
  const query = soloNoLeidas ? '?soloNoLeidas=true' : '';
  return apiFetch<NotificationRow[]>(`/notifications/me${query}`);
}

export function markNotificationAsRead(id: string) {
  return apiFetch<NotificationRow>(`/notifications/${id}/read`, {
    method: 'PATCH',
  });
}

export function markAllNotificationsAsRead() {
  return apiFetch<{ count: number }>('/notifications/read-all', {
    method: 'PATCH',
  });
}
