import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateEvent } from '../../features/events/api';
import type { EventRow } from '../../features/events/api';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import {
  TIME_ZONE_OPTIONS,
  getBrowserTimeZone,
  utcIsoToZonedDateTime,
  zonedDateTimeToUtcIso,
} from '../../lib/timezone';
import { eventFormSchema } from './eventFormSchema';
import type { EventFormValues } from './eventFormSchema';
import styles from './EventsPage.module.scss';

interface EventEditFormProps {
  event: EventRow;
  onDone: () => void;
}

export function EventEditForm({ event, onDone }: EventEditFormProps) {
  const queryClient = useQueryClient();
  const zonaHorariaNavegador = getBrowserTimeZone();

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

  const inicioInicial = utcIsoToZonedDateTime(
    event.fechaInicio,
    zonaHorariaNavegador,
  );
  const finInicial = event.fechaFin
    ? utcIsoToZonedDateTime(event.fechaFin, zonaHorariaNavegador)
    : null;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      nombre: event.nombre,
      fechaInicio: inicioInicial.fecha,
      horaInicio: inicioInicial.hora,
      zonaHoraria: zonaHorariaNavegador,
      fechaFin: finInicial?.fecha ?? '',
      horaFin: finInicial?.hora ?? '',
    },
  });

  const zonaHoraria = watch('zonaHoraria');

  useEffect(() => {
    const inicio = utcIsoToZonedDateTime(event.fechaInicio, zonaHoraria);
    setValue('fechaInicio', inicio.fecha);
    setValue('horaInicio', inicio.hora);

    if (event.fechaFin) {
      const fin = utcIsoToZonedDateTime(event.fechaFin, zonaHoraria);
      setValue('fechaFin', fin.fecha);
      setValue('horaFin', fin.hora);
    }
    // Solo debe recalcularse cuando cambia la zona horaria elegida, tomando
    // siempre como fuente el instante UTC ya guardado (no lo tipeado en el
    // formulario), para que cambiar de zona no desplace la fecha por arrastre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zonaHoraria]);

  const mutation = useMutation({
    mutationFn: (values: EventFormValues) =>
      updateEvent(event.id, {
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
      onDone();
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      className={styles.form}
    >
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={`edit-nombre-${event.id}`}>Nombre del evento</label>
          <input id={`edit-nombre-${event.id}`} {...register('nombre')} />
          {errors.nombre && (
            <span className={styles.error}>{errors.nombre.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`edit-fechaInicio-${event.id}`}>
            Fecha de inicio
          </label>
          <input
            id={`edit-fechaInicio-${event.id}`}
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
          <label htmlFor={`edit-horaInicio-${event.id}`}>Hora de inicio</label>
          <input
            id={`edit-horaInicio-${event.id}`}
            type="time"
            {...register('horaInicio')}
          />
          {errors.horaInicio && (
            <span className={styles.error}>{errors.horaInicio.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`edit-fechaFin-${event.id}`}>
            Fecha de fin (opcional)
          </label>
          <input
            id={`edit-fechaFin-${event.id}`}
            type="date"
            {...register('fechaFin')}
          />
          {errors.fechaFin && (
            <span className={styles.error}>{errors.fechaFin.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`edit-horaFin-${event.id}`}>
            Hora de fin (opcional)
          </label>
          <input
            id={`edit-horaFin-${event.id}`}
            type="time"
            {...register('horaFin')}
          />
          {errors.horaFin && (
            <span className={styles.error}>{errors.horaFin.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`edit-zonaHoraria-${event.id}`}>Zona horaria</label>
          <select id={`edit-zonaHoraria-${event.id}`} {...register('zonaHoraria')}>
            {zoneOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.zonaHoraria && (
            <span className={styles.error}>{errors.zonaHoraria.message}</span>
          )}
        </div>
      </div>

      <div className={styles.formActions}>
        <button
          type="submit"
          className="btn-primary"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancelar
        </button>
      </div>

      {mutation.isError && (
        <Alert variant="error">
          {mutation.error instanceof ApiError
            ? mutation.error.message
            : 'No se pudo guardar el evento. Intentá de nuevo.'}
        </Alert>
      )}
    </form>
  );
}
