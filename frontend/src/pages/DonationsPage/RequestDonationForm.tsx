import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createDonationRequest } from '../../features/donations/api';
import { fetchMyShips } from '../../features/ships/api';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import { MontoInput } from '../../components/MontoInput/MontoInput';
import styles from './DonationsPage.module.scss';

const requestSchema = z.object({
  shipId: z.string(),
  monto: z.number().positive('El monto debe ser mayor a 0.'),
  moneda: z.enum(['ORO', 'PERLAS']),
  motivo: z.string().trim().min(1, 'Ingresá el motivo.'),
  evidencia: z
    .custom<FileList>((value) => value instanceof FileList && value.length > 0, {
      message: 'Adjuntá una imagen como evidencia.',
    }),
});

type FormValues = z.infer<typeof requestSchema>;

export function RequestDonationForm() {
  const shipsQuery = useQuery({
    queryKey: ['ships-me'],
    queryFn: fetchMyShips,
    retry: false,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { moneda: 'ORO', shipId: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      createDonationRequest({
        shipId: values.shipId || undefined,
        monto: values.monto,
        moneda: values.moneda,
        motivo: values.motivo,
        evidencia: values.evidencia[0],
      }),
  });

  const misBarcos = shipsQuery.data ?? [];
  const necesitaElegirBarco = misBarcos.length > 1;

  return (
    <>
      <p className={styles.message}>
        Solicitá una donación opcional adjuntando una imagen como evidencia.
        Queda pendiente hasta que un administrador la revise.
      </p>

      <form
        onSubmit={handleSubmit((values) => {
          mutation.mutate(values, { onSuccess: () => reset() });
        })}
        className={styles.form}
      >
        {necesitaElegirBarco && (
          <div className={styles.field}>
            <label htmlFor="shipId">Barco</label>
            <select
              id="shipId"
              required={necesitaElegirBarco}
              {...register('shipId')}
            >
              <option value="">Seleccioná un barco…</option>
              {misBarcos.map((barco) => (
                <option key={barco.id} value={barco.id}>
                  {barco.nombreBarco} ({barco.idCuenta})
                </option>
              ))}
            </select>
            {errors.shipId && (
              <span className={styles.error}>{errors.shipId.message}</span>
            )}
          </div>
        )}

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
        </div>

        <div className={styles.field}>
          <label htmlFor="motivo">Motivo</label>
          <input id="motivo" {...register('motivo')} />
          {errors.motivo && (
            <span className={styles.error}>{errors.motivo.message}</span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="evidencia">Evidencia (imagen)</label>
          <input
            id="evidencia"
            type="file"
            accept="image/*"
            {...register('evidencia')}
          />
          {errors.evidencia && (
            <span className={styles.error}>{errors.evidencia.message}</span>
          )}
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Enviando…' : 'Notificar nueva donación'}
        </button>

        {mutation.isSuccess && (
          <Alert variant="success">
            Solicitud enviada. Queda pendiente de aprobación.
          </Alert>
        )}

        {mutation.isError && (
          <Alert variant="error">
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo enviar la solicitud. Intentá de nuevo.'}
          </Alert>
        )}
      </form>
    </>
  );
}
