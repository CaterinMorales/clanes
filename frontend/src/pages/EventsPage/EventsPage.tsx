import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createEvent, fetchEvents } from '../../features/events/api';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { EventDesigns } from './EventDesigns';
import styles from './EventsPage.module.scss';

const eventSchema = z
  .object({
    nombre: z.string().trim().min(1, 'Ingresá el nombre del evento.'),
    fechaInicio: z.string().min(1, 'Ingresá la fecha de inicio.'),
    horaInicio: z.string().min(1, 'Ingresá la hora de inicio.'),
    fechaFin: z.string(),
    horaFin: z.string(),
  })
  .refine((data) => !data.fechaFin || !!data.horaFin, {
    message: 'Ingresá también la hora de fin.',
    path: ['horaFin'],
  })
  .refine((data) => !data.horaFin || !!data.fechaFin, {
    message: 'Ingresá también la fecha de fin.',
    path: ['fechaFin'],
  })
  .refine(
    (data) => {
      if (!data.fechaFin || !data.horaFin) {
        return true;
      }
      const inicio = `${data.fechaInicio}T${data.horaInicio}:00Z`;
      const fin = `${data.fechaFin}T${data.horaFin}:00Z`;
      return fin >= inicio;
    },
    {
      message: 'La fecha/hora de fin no puede ser anterior a la de inicio.',
      path: ['fechaFin'],
    },
  );

type FormValues = z.infer<typeof eventSchema>;

export function EventsPage() {
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const [verFinalizados, setVerFinalizados] = useState(false);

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
    resolver: zodResolver(eventSchema),
    defaultValues: {
      nombre: '',
      fechaInicio: '',
      horaInicio: '',
      fechaFin: '',
      horaFin: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      createEvent({
        nombre: values.nombre,
        fechaInicio: new Date(
          `${values.fechaInicio}T${values.horaInicio}:00Z`,
        ).toISOString(),
        fechaFin:
          values.fechaFin && values.horaFin
            ? new Date(`${values.fechaFin}T${values.horaFin}:00Z`).toISOString()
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

  const isAdmin = currentUserQuery.data?.rol === 'ADMIN';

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
              <label htmlFor="horaInicio">Hora de inicio (UTC)</label>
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
              <label htmlFor="horaFin">Hora de fin (UTC, opcional)</label>
              <input id="horaFin" type="time" {...register('horaFin')} />
              {errors.horaFin && (
                <span className={styles.error}>{errors.horaFin.message}</span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Creando…' : 'Crear evento'}
          </button>

          {mutation.isError && (
            <p className={styles.error}>
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo crear el evento. Intentá de nuevo.'}
            </p>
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
          <EventDesigns key={event.id} event={event} isAdmin={isAdmin} />
        ))}
      </div>
    </div>
  );
}
