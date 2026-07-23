import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchPlayers } from '../../features/players/api';
import { createDonation } from '../../features/donations/api';
import { ApiError } from '../../lib/api';
import styles from './DonationsPage.module.scss';

const donationSchema = z.object({
  userId: z.string().min(1, 'Elegí un jugador.'),
  monto: z.number().positive('El monto debe ser mayor a 0.'),
  moneda: z.string().trim().min(1, 'Ingresá la moneda.'),
  motivo: z.string().trim().min(1, 'Ingresá el motivo.'),
  tipo: z.enum(['OPCIONAL', 'OBLIGATORIA', 'MULTA']),
});

type FormValues = z.infer<typeof donationSchema>;

export function DonationsPage() {
  const playersQuery = useQuery({
    queryKey: ['players'],
    queryFn: fetchPlayers,
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: { userId: '', monto: 0, moneda: '', motivo: '', tipo: 'OPCIONAL' },
  });

  const mutation = useMutation({
    mutationFn: createDonation,
  });

  const jugadoresUnicos = Array.from(
    new Map(
      (playersQuery.data ?? []).map((player) => [player.userId, player.jugador]),
    ),
  );

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Registrar donación</h1>
      </header>

      <p className={styles.message}>
        Cargá una donación ya comprobada a nombre de un jugador — queda
        aprobada de inmediato, sin necesidad de evidencia.
      </p>

      <form
        onSubmit={handleSubmit((values) => {
          mutation.mutate(values, { onSuccess: () => reset() });
        })}
        className={styles.form}
      >
        <div className={styles.field}>
          <label htmlFor="userId">Jugador</label>
          <select id="userId" {...register('userId')}>
            <option value="">Seleccioná un jugador…</option>
            {jugadoresUnicos.map(([userId, nombre]) => (
              <option key={userId} value={userId}>
                {nombre}
              </option>
            ))}
          </select>
          {errors.userId && (
            <span className={styles.error}>{errors.userId.message}</span>
          )}
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="monto">Monto</label>
            <input
              id="monto"
              type="number"
              step="0.01"
              {...register('monto', { valueAsNumber: true })}
            />
            {errors.monto && (
              <span className={styles.error}>{errors.monto.message}</span>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="moneda">Moneda</label>
            <input id="moneda" placeholder="ORO, PERLAS…" {...register('moneda')} />
            {errors.moneda && (
              <span className={styles.error}>{errors.moneda.message}</span>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="tipo">Tipo</label>
            <select id="tipo" {...register('tipo')}>
              <option value="OPCIONAL">Opcional</option>
              <option value="OBLIGATORIA">Obligatoria</option>
              <option value="MULTA">Multa</option>
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="motivo">Motivo</label>
          <input id="motivo" {...register('motivo')} />
          {errors.motivo && (
            <span className={styles.error}>{errors.motivo.message}</span>
          )}
        </div>

        <button
          type="submit"
          className={styles.submitButton}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Guardando…' : 'Registrar donación'}
        </button>

        {mutation.isSuccess && (
          <p className={styles.success}>Donación registrada como aprobada.</p>
        )}

        {mutation.isError && (
          <p className={styles.error}>
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo registrar la donación. Intentá de nuevo.'}
          </p>
        )}
      </form>
    </div>
  );
}
