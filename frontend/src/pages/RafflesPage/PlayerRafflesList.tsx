import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { fetchSorteosPublicados } from '../../features/raffles/api';
import type { Sorteo } from '../../types/raffle';
import { DataTable } from '../../components/DataTable/DataTable';
import styles from './RafflesPage.module.scss';

const TIPO_LABELS: Record<string, string> = {
  AZAR: 'Al azar',
  TICKETS: 'Por tickets',
  RANKING: 'Por ranking',
};

const ESTADO_LABELS: Record<string, string> = {
  PUBLICADO: 'Publicado',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
};

const columns: ColumnDef<Sorteo, unknown>[] = [
  {
    accessorKey: 'titulo',
    header: 'Título',
    cell: ({ row }) => (
      <Link to={`/sorteos/${row.original.id}`}>{row.original.titulo}</Link>
    ),
  },
  {
    accessorKey: 'tipo',
    header: 'Tipo',
    cell: ({ getValue }) => TIPO_LABELS[getValue<string>()] ?? getValue<string>(),
  },
  {
    accessorKey: 'estado',
    header: 'Estado',
    cell: ({ getValue }) => ESTADO_LABELS[getValue<string>()] ?? getValue<string>(),
  },
  {
    accessorKey: 'fechaInicio',
    header: 'Fecha de inicio',
    cell: ({ getValue }) => new Date(getValue<string>()).toLocaleString('es-AR'),
  },
];

export function PlayerRafflesList() {
  const sorteosQuery = useQuery({
    queryKey: ['sorteos-publicados'],
    queryFn: fetchSorteosPublicados,
    retry: false,
  });

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Sorteos</h1>
      </header>

      {sorteosQuery.isError && (
        <p className={styles.message}>No se pudieron cargar los sorteos.</p>
      )}

      {sorteosQuery.data && (
        <DataTable
          data={sorteosQuery.data}
          columns={columns}
          fileName="sorteos"
          emptyMessage="Todavía no hay sorteos publicados."
        />
      )}
    </div>
  );
}
