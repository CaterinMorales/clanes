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
    fechaFin: z.string(),
  })
  .refine(
    (data) => !data.fechaFin || data.fechaFin >= data.fechaInicio,
    {
      message: 'La fecha de fin no puede ser anterior a la de inicio.',
      path: ['fechaFin'],
    },
  );

type FormValues = z.infer<typeof eventSchema>;

export function EventsPage() {
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: { nombre: '', fechaInicio: '', fechaFin: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      createEvent({
        nombre: values.nombre,
        fechaInicio: new Date(`${values.fechaInicio}T00:00:00`).toISOString(),
        fechaFin: values.fechaFin
          ? new Date(`${values.fechaFin}T23:59:59`).toISOString()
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
              <label htmlFor="fechaFin">Fecha de fin (opcional)</label>
              <input id="fechaFin" type="date" {...register('fechaFin')} />
              {errors.fechaFin && (
                <span className={styles.error}>{errors.fechaFin.message}</span>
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

      <div className={styles.eventsList}>
        {(eventsQuery.data ?? []).length === 0 && (
          <p className={styles.message}>Todavía no hay eventos creados.</p>
        )}

        {(eventsQuery.data ?? []).map((event) => (
          <EventDesigns key={event.id} event={event} isAdmin={isAdmin} />
        ))}
      </div>
    </div>
  );
}
