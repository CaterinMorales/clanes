import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { fetchMyDonations } from '../../features/donations/api';
import type { MyDonationRow } from '../../types/donation';
import { DataTable } from '../../components/DataTable/DataTable';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { formatMonto } from '../../lib/formatMonto';
import styles from './MyDonationsPage.module.scss';

const baseColumns: ColumnDef<MyDonationRow, unknown>[] = [
  {
    id: 'barco',
    header: 'Barco',
    cell: ({ row }) =>
      `${row.original.barco} (${row.original.idCuenta})`,
  },
  {
    accessorKey: 'monto',
    header: 'Monto',
    cell: ({ getValue }) => formatMonto(getValue<number | string>()),
  },
  { accessorKey: 'moneda', header: 'Moneda' },
  {
    accessorKey: 'fecha',
    header: 'Fecha',
    cell: ({ getValue }) =>
      new Date(getValue<string>()).toLocaleDateString('es-AR'),
  },
  { accessorKey: 'motivo', header: 'Motivo' },
  { accessorKey: 'tipo', header: 'Tipo' },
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

  const pendientesColumns: ColumnDef<MyDonationRow, unknown>[] = [
    ...baseColumns,
    {
      id: 'evidencia',
      header: 'Evidencia',
      cell: ({ row }) =>
        row.original.evidenciaUrl ? (
          <a href={row.original.evidenciaUrl} target="_blank" rel="noreferrer">
            Ver evidencia
          </a>
        ) : (
          '—'
        ),
    },
  ];

  const aprobadasColumns: ColumnDef<MyDonationRow, unknown>[] = [...baseColumns];

  const rechazadasColumns: ColumnDef<MyDonationRow, unknown>[] = [
    ...baseColumns,
    {
      accessorKey: 'motivoRechazo',
      header: 'Motivo de rechazo',
      cell: ({ getValue }) => getValue<string | null>() ?? '—',
    },
  ];

  const data = donationsQuery.data ?? [];
  // Una donación PENDIENTE sin evidencia todavía no aparece acá — el jugador
  // la ve y sube la evidencia desde "Donaciones" (ver MyPendingDonations).
  // Recién llega al historial cuando ya hubo algún movimiento: evidencia
  // cargada (sigue PENDIENTE, esperando al admin) o ya resuelta.
  const pendientes = data.filter(
    (donation) => donation.estado === 'PENDIENTE' && donation.evidenciaUrl,
  );
  const aprobadas = data.filter((donation) => donation.estado === 'APROBADA');
  const rechazadas = data.filter((donation) => donation.estado === 'RECHAZADA');

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Mi historial de donaciones</h1>
      </header>

      {donationsQuery.data && (
        <>
          <section className={styles.section}>
            <h2>Pendientes</h2>
            <p className={styles.message}>
              Donaciones con evidencia ya cargada, esperando revisión de un
              administrador. Si te falta subir evidencia de una donación
              obligatoria o multa, hacelo desde "Donaciones".
            </p>
            <DataTable
              data={pendientes}
              columns={pendientesColumns}
              fileName="mis-donaciones-pendientes"
              emptyMessage="No tenés donaciones pendientes con evidencia cargada."
            />
          </section>

          <section className={styles.section}>
            <h2>Ya aprobadas</h2>
            <DataTable
              data={aprobadas}
              columns={aprobadasColumns}
              fileName="mis-donaciones-aprobadas"
              emptyMessage="Todavía no tenés donaciones aprobadas."
            />
          </section>

          {rechazadas.length > 0 && (
            <section className={styles.section}>
              <h2>Rechazadas</h2>
              <DataTable
                data={rechazadas}
                columns={rechazadasColumns}
                fileName="mis-donaciones-rechazadas"
                emptyMessage="No tenés donaciones rechazadas."
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}
