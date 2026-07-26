import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDesign } from '../../features/events/api';
import type { EventEstado, EventRow } from '../../features/events/api';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import { DesignItem } from './DesignItem';
import { EventEditForm } from './EventEditForm';
import styles from './EventsPage.module.scss';

interface EventDesignsProps {
  event: EventRow;
  isAdmin: boolean;
  currentUserId?: string;
}

const ESTADO_LABELS: Record<EventEstado, string> = {
  PROXIMAMENTE: 'Próximamente',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
};

export function EventDesigns({
  event,
  isAdmin,
  currentUserId,
}: EventDesignsProps) {
  const queryClient = useQueryClient();
  const [nombre, setNombre] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);

  const mutation = useMutation({
    mutationFn: (input: { nombre: string; imagen: File | null }) =>
      createDesign(event.id, {
        nombre: input.nombre,
        imagen: input.imagen ?? undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      setNombre('');
      setImagen(null);
    },
  });

  return (
    <div className={styles.eventCard}>
      <div className={styles.eventHeader}>
        <h2>{event.nombre}</h2>
        <span
          className={`${styles.estadoBadge} ${styles[`estado${event.estado}`]}`}
        >
          {ESTADO_LABELS[event.estado]}
        </span>
        {isAdmin && (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowEditForm((prev) => !prev)}
          >
            {showEditForm ? 'Cancelar' : 'Editar evento'}
          </button>
        )}
      </div>
      <p className={styles.eventDates}>
        {new Date(event.fechaInicio).toLocaleString('es-AR')}
        {event.fechaFin &&
          ` — ${new Date(event.fechaFin).toLocaleString('es-AR')}`}
      </p>

      {isAdmin && showEditForm && (
        <EventEditForm event={event} onDone={() => setShowEditForm(false)} />
      )}

      <ul className={styles.designList}>
        {event.designs.length === 0 && (
          <li className={styles.message}>Sin diseños todavía.</li>
        )}
        {event.designs.map((design) => (
          <DesignItem
            key={design.id}
            design={design}
            isAdmin={isAdmin}
            currentUserId={currentUserId}
          />
        ))}
      </ul>

      {isAdmin && (
        <form
          className={styles.designForm}
          onSubmit={(e) => {
            e.preventDefault();
            if (nombre.trim()) {
              mutation.mutate({ nombre, imagen });
            }
          }}
        >
          <input
            type="text"
            placeholder="Nombre del diseño…"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImagen(e.target.files?.[0] ?? null)}
          />
          <button
            type="submit"
            className="btn-primary"
            disabled={mutation.isPending || !nombre.trim()}
          >
            {mutation.isPending ? 'Agregando…' : 'Agregar diseño'}
          </button>
          {mutation.isError && (
            <Alert variant="error">
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo agregar el diseño.'}
            </Alert>
          )}
        </form>
      )}
    </div>
  );
}
