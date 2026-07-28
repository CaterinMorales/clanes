import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { fetchReturnsSummary } from '../../features/returns/api';
import type { ReturnSummaryRow } from '../../features/returns/api';
import { DataTable } from '../../components/DataTable/DataTable';
import { ReturnRowForm } from './ReturnRowForm';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import { formatMonto } from '../../lib/formatMonto';
import styles from './ReturnsPage.module.scss';

function montoColumn(
  accessorKey: keyof ReturnSummaryRow,
  header: string,
): ColumnDef<ReturnSummaryRow, unknown> {
  return {
    accessorKey,
    header,
    cell: ({ getValue }) => formatMonto(getValue<number | string>()),
  };
}

const columns: ColumnDef<ReturnSummaryRow, unknown>[] = [
  { accessorKey: 'barco', header: 'Barco' },
  montoColumn('donadoOro', 'Donado (oro)'),
  montoColumn('donadoPerlas', 'Donado (perlas)'),
  montoColumn('retornadoOro', 'Retornado (oro)'),
  montoColumn('retornadoPerlas', 'Retornado (perlas)'),
  montoColumn('restanteOro', 'Restante (oro)'),
  montoColumn('restantePerlas', 'Restante (perlas)'),
  {
    id: 'nuevoRetorno',
    header: 'Nuevo retorno',
    cell: ({ row }) => (
      <ReturnRowForm shipId={row.original.shipId} barco={row.original.barco} />
    ),
  },
];

export function ReturnsPage() {
  const currentUserQuery = useCurrentUser();

  const summaryQuery = useQuery({
    queryKey: ['returns-summary'],
    queryFn: fetchReturnsSummary,
    retry: false,
    enabled: isAdminOrAbove(currentUserQuery.data?.rol),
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

  if (currentUserQuery.data && !isAdminOrAbove(currentUserQuery.data.rol)) {
    return (
      <p className={styles.message}>
        Solo un administrador puede ver y registrar retornos.
      </p>
    );
  }

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Retornos de donaciones</h1>
      </header>

      <p className={styles.message}>
        Por cada jugador se muestra cuánto donó y cuánto se le retornó, separado
        por moneda. Registrá un nuevo retorno directamente desde la fila
        correspondiente.
      </p>

      {summaryQuery.data && (
        <DataTable
          data={summaryQuery.data}
          columns={columns}
          fileName="retornos"
          emptyMessage="Todavía no hay jugadores con barcos declarados."
        />
      )}
    </div>
  );
}
