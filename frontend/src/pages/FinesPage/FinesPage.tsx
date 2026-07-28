import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchPlayers } from '../../features/players/api';
import { createFine } from '../../features/fines/api';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import { Alert } from '../../components/Alert/Alert';
import { MontoInput } from '../../components/MontoInput/MontoInput';
import styles from './FinesPage.module.scss';

const fineSchema = z
  .object({
    monto: z.number().positive('El monto debe ser mayor a 0.'),
    moneda: z.enum(['ORO', 'PERLAS']),
    motivo: z.string().trim().min(1, 'Ingresá el motivo.'),
    fechaLimite: z.string().min(1, 'Ingresá la fecha límite.'),
    paraTodos: z.boolean(),
    shipIds: z.array(z.string()),
  })
  .refine((data) => data.paraTodos || data.shipIds.length > 0, {
    message: 'Seleccioná al menos un barco, o marcá "aplicar a todos".',
    path: ['shipIds'],
  });

type FormValues = z.infer<typeof fineSchema>;

export function FinesPage() {
  const currentUserQuery = useCurrentUser();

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
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(fineSchema),
    defaultValues: {
      monto: 0,
      moneda: 'ORO',
      motivo: '',
      fechaLimite: '',
      paraTodos: false,
      shipIds: [],
    },
  });

  const paraTodos = watch('paraTodos');

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      createFine({
        monto: values.monto,
        moneda: values.moneda,
        motivo: values.motivo,
        fechaLimite: new Date(`${values.fechaLimite}T23:59:59`).toISOString(),
        paraTodos: values.paraTodos,
        shipIds: values.paraTodos ? undefined : values.shipIds,
      }),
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

  if (forbidden || !isAdminOrAbove(currentUserQuery.data?.rol)) {
    return (
      <p className={styles.message}>Solo un administrador puede aplicar multas.</p>
    );
  }

  const barcos = playersQuery.data ?? [];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Multas</h1>
      </header>

      <p className={styles.message}>
        Genera una donación tipo multa, pendiente de pago, para uno o varios
        jugadores, con una fecha límite.
      </p>

      <form
        onSubmit={handleSubmit((values) => {
          mutation.mutate(values, {
            onSuccess: () => reset({ ...values, shipIds: [], paraTodos: false }),
          });
        })}
        className={styles.form}
      >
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
            <label htmlFor="fechaLimite">Fecha límite</label>
            <input id="fechaLimite" type="date" {...register('fechaLimite')} />
            {errors.fechaLimite && (
              <span className={styles.error}>{errors.fechaLimite.message}</span>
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

        <label className={styles.checkboxLabel}>
          <input type="checkbox" {...register('paraTodos')} />
          Aplicar a todos los jugadores del clan
        </label>

        {!paraTodos && (
          <Controller
            control={control}
            name="shipIds"
            render={({ field }) => (
              <div className={styles.playersList}>
                {barcos.map((barco) => (
                  <label key={barco.id} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={field.value.includes(barco.id)}
                      onChange={(event) => {
                        field.onChange(
                          event.target.checked
                            ? [...field.value, barco.id]
                            : field.value.filter((id) => id !== barco.id),
                        );
                      }}
                    />
                    {barco.nombreBarco} ({barco.idCuenta})
                  </label>
                ))}
              </div>
            )}
          />
        )}
        {errors.shipIds && (
          <span className={styles.error}>{errors.shipIds.message}</span>
        )}

        <button
          type="submit"
          className="btn-primary"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Aplicando…' : 'Aplicar multa'}
        </button>

        {mutation.isSuccess && (
          <Alert variant="success">
            Se generaron {mutation.data.multasGeneradas} multa(s) pendiente(s).
          </Alert>
        )}

        {mutation.isError && (
          <Alert variant="error">
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo aplicar la multa. Intentá de nuevo.'}
          </Alert>
        )}
      </form>
    </div>
  );
}
