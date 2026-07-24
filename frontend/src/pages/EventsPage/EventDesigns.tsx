import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDesign } from '../../features/events/api';
import type { EventRow } from '../../features/events/api';
import { ApiError } from '../../lib/api';
import { DesignItem } from './DesignItem';
import styles from './EventsPage.module.scss';

interface EventDesignsProps {
  event: EventRow;
  isAdmin: boolean;
}

export function EventDesigns({ event, isAdmin }: EventDesignsProps) {
  const queryClient = useQueryClient();
  const [nombre, setNombre] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);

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
      <h2>{event.nombre}</h2>
      <p className={styles.eventDates}>
        {new Date(event.fechaInicio).toLocaleDateString('es-AR')}
        {event.fechaFin &&
          ` — ${new Date(event.fechaFin).toLocaleDateString('es-AR')}`}
      </p>

      <ul className={styles.designList}>
        {event.designs.length === 0 && (
          <li className={styles.message}>Sin diseños todavía.</li>
        )}
        {event.designs.map((design) => (
          <DesignItem key={design.id} design={design} isAdmin={isAdmin} />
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
          <button type="submit" disabled={mutation.isPending || !nombre.trim()}>
            {mutation.isPending ? 'Agregando…' : 'Agregar diseño'}
          </button>
          {mutation.isError && (
            <span className={styles.error}>
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : 'No se pudo agregar el diseño.'}
            </span>
          )}
        </form>
      )}
    </div>
  );
}
