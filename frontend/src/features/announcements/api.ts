import { apiFetch } from '../../lib/api';

export interface Announcement {
  id: string;
  titulo: string;
  contenido: string;
  linkUrl: string | null;
  autorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAnnouncementInput {
  titulo: string;
  contenido: string;
}

export interface UpdateAnnouncementInput {
  titulo?: string;
  contenido?: string;
}

export function fetchAnnouncements() {
  return apiFetch<Announcement[]>('/announcements');
}

export function createAnnouncement(data: CreateAnnouncementInput) {
  return apiFetch<Announcement>('/announcements', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAnnouncement(id: string, data: UpdateAnnouncementInput) {
  return apiFetch<Announcement>(`/announcements/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteAnnouncement(id: string) {
  return apiFetch<Announcement>(`/announcements/${id}`, { method: 'DELETE' });
}
