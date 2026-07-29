import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements,
  updateAnnouncement,
} from '../../features/announcements/api';
import {
  fetchClanSettings,
  updateClanSettings,
} from '../../features/clanSettings/api';
import type { UpdateClanSettingsInput } from '../../features/clanSettings/api';
import { fetchEvents } from '../../features/events/api';
import { fetchSorteosPublicados } from '../../features/raffles/api';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { EventCountdown } from '../../components/EventCountdown/EventCountdown';
import { RaffleCountdown } from '../../components/RaffleCountdown/RaffleCountdown';
import { RaffleTopRanking } from '../../components/RaffleTopRanking/RaffleTopRanking';
import { Alert } from '../../components/Alert/Alert';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import styles from './HomePage.module.scss';

const SOCIAL_LINKS: {
  key: keyof UpdateClanSettingsInput;
  label: string;
  copyOnly?: boolean;
}[] = [
  { key: 'discordUrl', label: 'Discord' },
  { key: 'teamspeakUrl', label: 'TeamSpeak', copyOnly: true },
  { key: 'whatsappUrl', label: 'WhatsApp' },
  { key: 'youtubeUrl', label: 'YouTube' },
];

export function HomePage() {
  const queryClient = useQueryClient();
  const currentUserQuery = useCurrentUser();

  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const announcementsQuery = useQuery({
    queryKey: ['announcements'],
    queryFn: fetchAnnouncements,
    retry: false,
  });

  const clanSettingsQuery = useQuery({
    queryKey: ['clan-settings'],
    queryFn: fetchClanSettings,
    retry: false,
  });

  const eventsQuery = useQuery({
    queryKey: ['events'],
    queryFn: () => fetchEvents(),
    retry: false,
  });

  const sorteosQuery = useQuery({
    queryKey: ['sorteos-publicados'],
    queryFn: fetchSorteosPublicados,
    retry: false,
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setTitulo('');
      setContenido('');
    },
  });

  const updateAnnouncementMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof updateAnnouncement>[1];
    }) => updateAnnouncement(id, data),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });

  const deleteAnnouncementMutation = useMutation({
    mutationFn: deleteAnnouncement,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });

  const updateSettingsMutation = useMutation({
    mutationFn: updateClanSettings,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['clan-settings'] }),
  });

  const authError =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 401;
  const forbidden =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 403;

  if (authError) {
    clearToken();
    return <p className={styles.message}>Tu sesión expiró, volvé a loguearte.</p>;
  }

  if (forbidden) {
    return (
      <p className={styles.message}>
        Tu ingreso al clan todavía no fue aprobado por un administrador.
      </p>
    );
  }

  const isAdmin = isAdminOrAbove(currentUserQuery.data?.rol);
  const settings = clanSettingsQuery.data;
  const activeSocialLinks = SOCIAL_LINKS.filter(
    ({ key }) => settings?.[key as keyof typeof settings],
  );

  async function copiarValor(key: string, valor: string) {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Sin permiso/soporte de clipboard en el navegador — se ignora, el
      // valor sigue visible en pantalla para copiar a mano.
    }
  }

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Inicio</h1>
      </header>

      {eventsQuery.data && (
        <section className={styles.section}>
          <h2>Próximo evento</h2>
          <EventCountdown events={eventsQuery.data} />
        </section>
      )}

      {sorteosQuery.data && sorteosQuery.data.length > 0 && (
        <section className={styles.section}>
          <h2>Sorteos</h2>
          <RaffleCountdown sorteos={sorteosQuery.data} />
          <RaffleTopRanking sorteos={sorteosQuery.data} />
        </section>
      )}

      <section className={styles.section}>
        <h2>Redes sociales del clan</h2>

        {activeSocialLinks.length > 0 ? (
          <ul className={styles.socialList}>
            {activeSocialLinks.map(({ key, label, copyOnly }) => {
              const valor = settings?.[key as keyof typeof settings] ?? '';
              if (copyOnly) {
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => copiarValor(key, valor)}
                    >
                      {copiedKey === key ? '¡Copiado!' : `Copiar ${label}`}
                    </button>
                  </li>
                );
              }
              return (
                <li key={key}>
                  <a href={valor} target="_blank" rel="noreferrer">
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          !isAdmin && (
            <p className={styles.message}>
              Todavía no hay redes sociales configuradas.
            </p>
          )
        )}

        {isAdmin && clanSettingsQuery.data && (
          <div className={styles.form}>
            <div className={styles.row}>
              {SOCIAL_LINKS.map(({ key, label, copyOnly }) => (
                <div className={styles.field} key={key}>
                  <label htmlFor={key}>{label}</label>
                  <input
                    id={key}
                    defaultValue={settings?.[key as keyof typeof settings] ?? ''}
                    placeholder={
                      copyOnly
                        ? `Dirección de ${label} (no es una URL)`
                        : `URL de ${label}`
                    }
                    onBlur={(event) => {
                      const value = event.target.value.trim();
                      if (value !== (settings?.[key as keyof typeof settings] ?? '')) {
                        updateSettingsMutation.mutate({ [key]: value });
                      }
                    }}
                  />
                </div>
              ))}
            </div>

            {updateSettingsMutation.isError && (
              <Alert variant="error">
                {updateSettingsMutation.error instanceof ApiError
                  ? updateSettingsMutation.error.message
                  : 'No se pudo guardar. Intentá de nuevo.'}
              </Alert>
            )}
          </div>
        )}
      </section>

      {isAdmin && clanSettingsQuery.data && (
        <section className={styles.section}>
          <h2>Notificaciones de Discord (webhooks)</h2>
          <p className={styles.message}>
            Distintos del link de Discord de arriba: acá se configuran los
            webhooks que envían mensajes automáticos a canales del servidor.
          </p>

          <div className={styles.form}>
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="discordWebhookUrl">
                  Webhook — avisos generales
                </label>
                <input
                  id="discordWebhookUrl"
                  defaultValue={settings?.discordWebhookUrl ?? ''}
                  placeholder="URL del webhook de Discord"
                  onBlur={(event) => {
                    const value = event.target.value.trim();
                    if (value !== (settings?.discordWebhookUrl ?? '')) {
                      updateSettingsMutation.mutate({
                        discordWebhookUrl: value,
                      });
                    }
                  }}
                />
                <p className={styles.hint}>
                  Nuevas donaciones/multas obligatorias y sorteos publicados.
                </p>
              </div>
              <div className={styles.field}>
                <label htmlFor="discordWebhookAccionesUrl">
                  Webhook — requiere tu acción
                </label>
                <input
                  id="discordWebhookAccionesUrl"
                  defaultValue={settings?.discordWebhookAccionesUrl ?? ''}
                  placeholder="URL del webhook de Discord"
                  onBlur={(event) => {
                    const value = event.target.value.trim();
                    if (
                      value !== (settings?.discordWebhookAccionesUrl ?? '')
                    ) {
                      updateSettingsMutation.mutate({
                        discordWebhookAccionesUrl: value,
                      });
                    }
                  }}
                />
                <p className={styles.hint}>
                  Donaciones pendientes de revisión y solicitudes de ingreso
                  nuevas.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className={styles.section}>
        <h2>Anuncios oficiales</h2>

        {isAdmin && (
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              if (titulo.trim() && contenido.trim()) {
                createAnnouncementMutation.mutate({ titulo, contenido });
              }
            }}
          >
            <div className={styles.field}>
              <label htmlFor="titulo">Título</label>
              <input
                id="titulo"
                value={titulo}
                onChange={(event) => setTitulo(event.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="contenido">Contenido</label>
              <textarea
                id="contenido"
                value={contenido}
                onChange={(event) => setContenido(event.target.value)}
                rows={3}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={createAnnouncementMutation.isPending}
            >
              {createAnnouncementMutation.isPending
                ? 'Publicando…'
                : 'Publicar anuncio'}
            </button>

            {createAnnouncementMutation.isError && (
              <Alert variant="error">
                {createAnnouncementMutation.error instanceof ApiError
                  ? createAnnouncementMutation.error.message
                  : 'No se pudo publicar el anuncio. Intentá de nuevo.'}
              </Alert>
            )}
          </form>
        )}

        {announcementsQuery.data && announcementsQuery.data.length === 0 && (
          <p className={styles.message}>Todavía no hay anuncios publicados.</p>
        )}

        <ul className={styles.announcementList}>
          {announcementsQuery.data?.map((announcement) => (
            <li key={announcement.id} className={styles.announcementItem}>
              {isAdmin ? (
                <>
                  <input
                    type="text"
                    defaultValue={announcement.titulo}
                    className={styles.editableTitle}
                    onBlur={(event) => {
                      const value = event.target.value.trim();
                      if (value && value !== announcement.titulo) {
                        updateAnnouncementMutation.mutate({
                          id: announcement.id,
                          data: { titulo: value },
                        });
                      }
                    }}
                  />
                  <textarea
                    defaultValue={announcement.contenido}
                    className={styles.editableContent}
                    rows={2}
                    onBlur={(event) => {
                      const value = event.target.value.trim();
                      if (value && value !== announcement.contenido) {
                        updateAnnouncementMutation.mutate({
                          id: announcement.id,
                          data: { contenido: value },
                        });
                      }
                    }}
                  />
                  <ConfirmDialog
                    trigger={
                      <button type="button" className="btn-danger">
                        Eliminar
                      </button>
                    }
                    title="Eliminar anuncio"
                    description={`¿Confirmás eliminar el anuncio "${announcement.titulo}"?`}
                    confirmLabel="Eliminar"
                    variant="danger"
                    onConfirm={() =>
                      deleteAnnouncementMutation.mutate(announcement.id)
                    }
                  />
                </>
              ) : (
                <>
                  <h3>{announcement.titulo}</h3>
                  <p>{announcement.contenido}</p>
                  {announcement.linkUrl && (
                    <Link to={announcement.linkUrl}>Ver más</Link>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
