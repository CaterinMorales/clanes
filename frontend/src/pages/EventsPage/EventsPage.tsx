import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createEvent, fetchEvents } from '../../features/events/api';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import { Alert } from '../../components/Alert/Alert';
import {
  TIME_ZONE_OPTIONS,
  getBrowserTimeZone,
  zonedDateTimeToUtcIso,
} from '../../lib/timezone';
import { eventFormSchema } from './eventFormSchema';
import type { EventFormValues } from './eventFormSchema';
import { EventDesigns } from './EventDesigns';
import styles from './EventsPage.module.scss';

type FormValues = EventFormValues;

export function EventsPage() {
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const [verFinalizados, setVerFinalizados] = useState(false);
  const [zonaHorariaNavegador] = useState(getBrowserTimeZone);

  const zoneOptions = TIME_ZONE_OPTIONS.some(
    (option) => option.value === zonaHorariaNavegador,
  )
    ? TIME_ZONE_OPTIONS
    : [
        {
          value: zonaHorariaNavegador,
          label: `Mi zona horaria (${zonaHorariaNavegador})`,
        },
        ...TIME_ZONE_OPTIONS,
      ];

  const eventsQuery = useQuery({
    queryKey: ['events', { verFinalizados }],
    queryFn: () => fetchEvents(verFinalizados),
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      nombre: '',
      fechaInicio: '',
      horaInicio: '',
      zonaHoraria: zonaHorariaNavegador,
      fechaFin: '',
      horaFin: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      createEvent({
        nombre: values.nombre,
        fechaInicio: zonedDateTimeToUtcIso(
          values.fechaInicio,
          values.horaInicio,
          values.zonaHoraria,
        ),
        fechaFin:
          values.fechaFin && values.horaFin
            ? zonedDateTimeToUtcIso(
                values.fechaFin,
                values.horaFin,
                values.zonaHoraria,
              )
            : undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      reset();
    },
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

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Eventos y diseños</h1>
      </header>

      {isAdmin && (
        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className={styles.form}
        >
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="nombre">Nombre del evento</label>
              <input id="nombre" {...register('nombre')} />
              {errors.nombre && (
                <span className={styles.error}>{errors.nombre.message}</span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="fechaInicio">Fecha de inicio</label>
              <input
                id="fechaInicio"
                type="date"
                {...register('fechaInicio')}
              />
              {errors.fechaInicio && (
                <span className={styles.error}>
                  {errors.fechaInicio.message}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="horaInicio">Hora de inicio</label>
              <input id="horaInicio" type="time" {...register('horaInicio')} />
              {errors.horaInicio && (
                <span className={styles.error}>
                  {errors.horaInicio.message}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="fechaFin">Fecha de fin (opcional)</label>
              <input id="fechaFin" type="date" {...register('fechaFin')} />
              {errors.fechaFin && (
                <span className={styles.error}>{errors.fechaFin.message}</span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="horaFin">Hora de fin (opcional)</label>
              <input id="horaFin" type="time" {...register('horaFin')} />
              {errors.horaFin && (
                <span className={styles.error}>{errors.horaFin.message}</span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="zonaHoraria">Zona horaria</label>
              <select id="zonaHoraria" {...register('zonaHoraria')}>
                {zoneOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {errors.zonaHoraria && (
                <span className={styles.error}>
                  {errors.zonaHoraria.message}
                </span>
              )}
            </div>
          </div>

          <p className={styles.message}>
            La fecha y hora se interpretan en la zona horaria elegida — el
            sistema las convierte y las muestra correctamente a cada jugador
            en su propia zona horaria.
          </p>

          <button
            type="submit"
            className="btn-primary"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Creando…' : 'Crear evento'}
          </button>

          {mutation.isError && (
            <Alert variant="error">
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo crear el evento. Intentá de nuevo.'}
            </Alert>
          )}
        </form>
      )}

      <label className={styles.checkboxLabel}>
        <input
          type="checkbox"
          checked={verFinalizados}
          onChange={(event) => setVerFinalizados(event.target.checked)}
        />
        Ver finalizados
      </label>

      <div className={styles.eventsList}>
        {(eventsQuery.data ?? []).length === 0 && (
          <p className={styles.message}>
            {verFinalizados
              ? 'Todavía no hay eventos creados.'
              : 'No hay eventos próximos o en curso. Activá "Ver finalizados" para ver los anteriores.'}
          </p>
        )}

        {(eventsQuery.data ?? []).map((event) => (
          <EventDesigns
            key={event.id}
            event={event}
            isAdmin={isAdmin}
            currentUserId={currentUserQuery.data?.id}
          />
        ))}
      </div>
    </div>
  );
}
