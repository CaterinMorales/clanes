import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchPlayers } from '../../features/players/api';
import { createDonation } from '../../features/donations/api';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import { MontoInput } from '../../components/MontoInput/MontoInput';
import styles from './DonationsPage.module.scss';

const donationSchema = z.object({
  shipId: z.string().min(1, 'Elegí un barco.'),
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
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      shipId: '',
      monto: 0,
      moneda: 'ORO',
      motivo: '',
      tipo: 'OPCIONAL',
    },
  });

  const mutation = useMutation({
    mutationFn: createDonation,
  });

  const barcos = playersQuery.data ?? [];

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
          <label htmlFor="shipId">Barco</label>
          <select id="shipId" {...register('shipId')}>
            <option value="">Seleccioná un barco…</option>
            {barcos.map((barco) => (
              <option key={barco.id} value={barco.id}>
                {barco.nombreBarco} ({barco.idCuenta})
              </option>
            ))}
          </select>
          {errors.shipId && (
            <span className={styles.error}>{errors.shipId.message}</span>
          )}
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="monto">Monto</label>
            <Controller
              control={control}
              name="monto"
              render={({ field }) => (
                <MontoInput
                  id="monto"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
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
          className="btn-primary"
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
