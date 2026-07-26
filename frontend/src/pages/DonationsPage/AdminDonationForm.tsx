import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchPlayers } from '../../features/players/api';
import { createDonation } from '../../features/donations/api';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import styles from './DonationsPage.module.scss';

const donationSchema = z.object({
  userId: z.string().min(1, 'Elegí un barco.'),
  monto: z.number().positive('El monto debe ser mayor a 0.'),
  moneda: z.enum(['ORO', 'PERLAS']),
  motivo: z.string().trim().min(1, 'Ingresá el motivo.'),
  tipo: z.enum(['OPCIONAL', 'OBLIGATORIA', 'MULTA']),
});

type FormValues = z.infer<typeof donationSchema>;

export function AdminDonationForm() {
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
    defaultValues: {
      userId: '',
      monto: 0,
      moneda: 'ORO',
      motivo: '',
      tipo: 'OPCIONAL',
    },
  });

  const mutation = useMutation({
    mutationFn: createDonation,
  });

  const jugadoresUnicos = Array.from(
    new Map(
      (playersQuery.data ?? []).map((player) => [
        player.userId,
        player.nombreBarco,
      ]),
    ),
  );

  return (
    <>
      <p className={styles.message}>
        Cargá una donación ya comprobada a nombre de un barco — queda
        aprobada de inmediato, sin necesidad de evidencia.
      </p>

      <form
        onSubmit={handleSubmit((values) => {
          mutation.mutate(values, { onSuccess: () => reset() });
        })}
        className={styles.form}
      >
        <div className={styles.field}>
          <label htmlFor="userId">Barco</label>
          <select id="userId" {...register('userId')}>
            <option value="">Seleccioná un barco…</option>
            {jugadoresUnicos.map(([userId, nombreBarco]) => (
              <option key={userId} value={userId}>
                {nombreBarco}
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
            <select id="moneda" {...register('moneda')}>
              <option value="ORO">Oro</option>
              <option value="PERLAS">Perlas</option>
            </select>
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
          <Alert variant="success">Donación registrada como aprobada.</Alert>
        )}

        {mutation.isError && (
          <Alert variant="error">
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo registrar la donación. Intentá de nuevo.'}
          </Alert>
        )}
      </form>
    </>
  );
}
