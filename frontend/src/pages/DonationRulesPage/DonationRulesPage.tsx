import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import {
  createDonationRule,
  fetchDonationRules,
} from '../../features/donationRules/api';
import type { DonationRuleSummary } from '../../types/donationRule';
import { DataTable } from '../../components/DataTable/DataTable';
import { Alert } from '../../components/Alert/Alert';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import styles from './DonationRulesPage.module.scss';

const CONDICION_LABELS: Record<string, string> = {
  IGUAL: 'Igual a',
  MAYOR_IGUAL: 'Mayor o igual a',
  MENOR_IGUAL: 'Menor o igual a',
};

const rulesColumns: ColumnDef<DonationRuleSummary, unknown>[] = [
  { accessorKey: 'motivo', header: 'Motivo' },
  {
    id: 'condicionNivel',
    header: 'Condición',
    cell: ({ row }) =>
      `${CONDICION_LABELS[row.original.condicion] ?? row.original.condicion} ${row.original.nivel}`,
  },
  {
    id: 'montoMoneda',
    header: 'Monto',
    cell: ({ row }) => `${row.original.monto} ${row.original.moneda}`,
  },
  { accessorKey: 'donacionesGeneradas', header: 'Generadas' },
  { accessorKey: 'donacionesAprobadas', header: 'Aprobadas' },
  { accessorKey: 'donacionesPendientes', header: 'Pendientes' },
];

const ruleSchema = z.object({
  monto: z.number().positive('El monto debe ser mayor a 0.'),
  moneda: z.enum(['ORO', 'PERLAS']),
  motivo: z.string().trim().min(1, 'Ingresá el motivo.'),
  condicion: z.enum(['IGUAL', 'MAYOR_IGUAL', 'MENOR_IGUAL']),
  nivel: z.number().min(0, 'El nivel debe ser 0 o mayor.'),
});

type FormValues = z.infer<typeof ruleSchema>;

export function DonationRulesPage() {
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();

  const rulesQuery = useQuery({
    queryKey: ['donation-rules'],
    queryFn: fetchDonationRules,
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      monto: 0,
      moneda: 'ORO',
      motivo: '',
      condicion: 'MAYOR_IGUAL',
      nivel: 0,
    },
  });

  const mutation = useMutation({
    mutationFn: createDonationRule,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['donation-rules'] }),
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
      <p className={styles.message}>
        Solo un administrador puede configurar reglas de donación.
      </p>
    );
  }

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Reglas de donación obligatoria</h1>
      </header>

      <p className={styles.message}>
        Al crear una regla, se genera automáticamente una donación obligatoria
        pendiente para cada jugador cuyo nivel de mapa cumpla la condición (se
        evalúa por el nivel más alto entre sus barcos).
      </p>

      <form
        onSubmit={handleSubmit((values) => {
          mutation.mutate(values, { onSuccess: () => reset() });
        })}
        className={styles.form}
      >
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
        </div>

        <div className={styles.field}>
          <label htmlFor="motivo">Motivo</label>
          <input id="motivo" {...register('motivo')} />
          {errors.motivo && (
            <span className={styles.error}>{errors.motivo.message}</span>
          )}
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="condicion">Condición de nivel de mapa</label>
            <select id="condicion" {...register('condicion')}>
              <option value="IGUAL">Igual a</option>
              <option value="MAYOR_IGUAL">Mayor o igual a</option>
              <option value="MENOR_IGUAL">Menor o igual a</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="nivel">Nivel de referencia</label>
            <input
              id="nivel"
              type="number"
              {...register('nivel', { valueAsNumber: true })}
            />
            {errors.nivel && (
              <span className={styles.error}>{errors.nivel.message}</span>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Creando…' : 'Crear regla'}
        </button>

        {mutation.isSuccess && (
          <Alert variant="success">
            Regla creada. Se generaron {mutation.data.donacionesGeneradas}{' '}
            donación(es) obligatoria(s) pendiente(s).
          </Alert>
        )}

        {mutation.isError && (
          <Alert variant="error">
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo crear la regla. Intentá de nuevo.'}
          </Alert>
        )}
      </form>

      {rulesQuery.data && (
        <DataTable
          data={rulesQuery.data}
          columns={rulesColumns}
          fileName="reglas-donacion"
          emptyMessage="Todavía no hay reglas de donación creadas."
        />
      )}
    </div>
  );
}
