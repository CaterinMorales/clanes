import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { fetchMyDonations } from '../../features/donations/api';
import type { MyDonationRow } from '../../types/donation';
import { DataTable } from '../../components/DataTable/DataTable';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import styles from './MyDonationsPage.module.scss';

const columns: ColumnDef<MyDonationRow, unknown>[] = [
  { accessorKey: 'monto', header: 'Monto' },
  { accessorKey: 'moneda', header: 'Moneda' },
  {
    accessorKey: 'fecha',
    header: 'Fecha',
    cell: ({ getValue }) =>
      new Date(getValue<string>()).toLocaleDateString('es-AR'),
  },
  { accessorKey: 'motivo', header: 'Motivo' },
  { accessorKey: 'tipo', header: 'Tipo' },
  { accessorKey: 'estado', header: 'Estado' },
  {
    accessorKey: 'comentarioAdmin',
    header: 'Comentario admin',
    cell: ({ getValue }) => getValue<string | null>() ?? '—',
  },
  {
    accessorKey: 'motivoRechazo',
    header: 'Motivo de rechazo',
    cell: ({ getValue }) => getValue<string | null>() ?? '—',
  },
];

export function MyDonationsPage() {
  const currentUserQuery = useCurrentUser();

  const donationsQuery = useQuery({
    queryKey: ['my-donations'],
    queryFn: fetchMyDonations,
    retry: false,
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

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Mi historial de donaciones</h1>
      </header>

      {donationsQuery.data && (
        <DataTable
          data={donationsQuery.data}
          columns={columns}
          fileName="mis-donaciones"
          emptyMessage="Todavía no tenés donaciones registradas."
        />
      )}
    </div>
  );
}
