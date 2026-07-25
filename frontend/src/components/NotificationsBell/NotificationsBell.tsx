import * as Dialog from '@radix-ui/react-dialog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../features/notifications/api';
import styles from './NotificationsBell.module.scss';

const POLL_INTERVAL_MS = 15000;

export function NotificationsBell() {
  const queryClient = useQueryClient();

  const unreadQuery = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => fetchNotifications(true),
    refetchInterval: POLL_INTERVAL_MS,
    retry: false,
  });

  const markAsReadMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['notifications', 'unread'],
      });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['notifications', 'unread'],
      });
    },
  });

  const unread = unreadQuery.data ?? [];

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={styles.bellButton}
          aria-label="Notificaciones"
        >
          🔔
          {unread.length > 0 && (
            <span className={styles.badge}>{unread.length}</span>
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.content}>
          <Dialog.Title className={styles.title}>Notificaciones</Dialog.Title>
          {unread.length === 0 && (
            <p className={styles.empty}>No tenés notificaciones pendientes.</p>
          )}
          {unread.length > 0 && (
            <button
              type="button"
              className={styles.markAllButton}
              disabled={markAllAsReadMutation.isPending}
              onClick={() => markAllAsReadMutation.mutate()}
            >
              {markAllAsReadMutation.isPending
                ? 'Marcando…'
                : 'Marcar todas como leídas'}
            </button>
          )}
          <ul className={styles.list}>
            {unread.map((notification) => (
              <li key={notification.id} className={styles.item}>
                <p className={styles.message}>{notification.mensaje}</p>
                <button
                  type="button"
                  className={styles.readButton}
                  disabled={markAsReadMutation.isPending}
                  onClick={() => markAsReadMutation.mutate(notification.id)}
                >
                  Marcar como leída
                </button>
              </li>
            ))}
          </ul>
          <Dialog.Close asChild>
            <button type="button" className={styles.closeButton}>
              Cerrar
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
