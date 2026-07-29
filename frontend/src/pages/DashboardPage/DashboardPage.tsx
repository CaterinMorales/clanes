import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { fetchDashboardResumen } from '../../features/dashboard/api';
import type { RankingBarco, MovimientoReciente } from '../../types/dashboard';
import { DataTable } from '../../components/DataTable/DataTable';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { isAdminOrAbove } from '../../lib/roles';
import { formatMonto } from '../../lib/formatMonto';
import { clearToken } from '../../lib/session';
import { ApiError } from '../../lib/api';
import styles from './DashboardPage.module.scss';

const RANKING_COLUMNS: ColumnDef<RankingBarco, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
  {
    accessorKey: 'total',
    header: 'Donado',
    cell: ({ getValue }) => formatMonto(getValue<number>()),
  },
];

export function DashboardPage() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const currentUserQuery = useCurrentUser();
  const isAdmin = isAdminOrAbove(currentUserQuery.data?.rol);

  const resumenQuery = useQuery({
    queryKey: ['dashboard-resumen', desde, hasta],
    queryFn: () => fetchDashboardResumen({ desde, hasta }),
    retry: false,
    enabled: currentUserQuery.isSuccess,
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

  const actividadColumns: ColumnDef<MovimientoReciente, unknown>[] = [
    {
      accessorKey: 'fecha',
      header: 'Fecha',
      cell: ({ getValue }) =>
        new Date(getValue<string>()).toLocaleDateString('es-AR'),
    },
    {
      accessorKey: 'tipo',
      header: 'Tipo',
      cell: ({ getValue }) =>
        getValue<string>() === 'DONACION' ? 'Donación' : 'Retorno',
    },
    { accessorKey: 'nombreBarco', header: 'Barco' },
    {
      accessorKey: 'monto',
      header: 'Monto',
      cell: ({ getValue }) => formatMonto(getValue<number>()),
    },
    { accessorKey: 'moneda', header: 'Moneda' },
    {
      accessorKey: 'motivo',
      header: 'Motivo',
      cell: ({ getValue }) => getValue<string | null>() ?? '—',
    },
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Panel</h1>
      </header>

      <div className={styles.filters}>
        <div className={styles.field}>
          <label htmlFor="dashboard-desde">Desde</label>
          <input
            id="dashboard-desde"
            type="date"
            value={desde}
            onChange={(event) => setDesde(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="dashboard-hasta">Hasta</label>
          <input
            id="dashboard-hasta"
            type="date"
            value={hasta}
            onChange={(event) => setHasta(event.target.value)}
          />
        </div>
      </div>

      {resumenQuery.data && (
        <>
          <section className={styles.totalsSection}>
            {resumenQuery.data.totalesPorMoneda.map((total) => (
              <div key={total.moneda} className={styles.totalCard}>
                <p className={styles.totalLabel}>Total donado — {total.moneda}</p>
                <p className={styles.totalValue}>{formatMonto(total.total)}</p>
              </div>
            ))}
          </section>

          {isAdmin && (
            <>
              <section className={styles.listSection}>
                <h2>Ranking de aportantes (ORO)</h2>
                <DataTable
                  data={resumenQuery.data.rankingBarcos.ORO}
                  columns={RANKING_COLUMNS}
                  fileName="ranking-aportantes-oro"
                  emptyMessage="Sin aportantes en este rango."
                />
              </section>

              <section className={styles.listSection}>
                <h2>Ranking de aportantes (PERLAS)</h2>
                <DataTable
                  data={resumenQuery.data.rankingBarcos.PERLAS}
                  columns={RANKING_COLUMNS}
                  fileName="ranking-aportantes-perlas"
                  emptyMessage="Sin aportantes en este rango."
                />
              </section>
            </>
          )}

          <section className={styles.listSection}>
            <h2>Actividad reciente</h2>
            <DataTable
              data={resumenQuery.data.actividadReciente}
              columns={actividadColumns}
              fileName="actividad-reciente"
              emptyMessage="No hay movimientos en el rango seleccionado."
            />
          </section>
        </>
      )}
    </div>
  );
}
