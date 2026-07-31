import type { ColumnDef } from '@tanstack/react-table';
import type {
  ParticipanteAzar,
  ParticipanteRanking,
  ParticipanteTickets,
  SorteoParticipantesResponse,
} from '../../types/raffle';
import { DataTable } from '../DataTable/DataTable';
import { formatMonto } from '../../lib/formatMonto';
import styles from './RaffleParticipantsTable.module.scss';

const AZAR_COLUMNS: ColumnDef<ParticipanteAzar, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
];

const TICKETS_COLUMNS: ColumnDef<ParticipanteTickets, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
  { accessorKey: 'tickets', header: 'Tickets' },
  {
    id: 'progreso',
    header: 'Para el próximo ticket',
    cell: ({ row }) => {
      const { progresoProximoTicket } = row.original;
      if (progresoProximoTicket.length === 0) {
        return null;
      }
      return (
        <div className={styles.progresoList}>
          {progresoProximoTicket.map((progreso) => {
            const porcentaje = Math.min(
              100,
              Math.round((progreso.actual / progreso.total) * 100),
            );
            return (
              <div key={progreso.moneda} className={styles.progresoBar}>
                <div
                  className={styles.progresoFill}
                  style={{ width: `${porcentaje}%` }}
                />
                <span className={styles.progresoLabel}>
                  {formatMonto(progreso.actual)} / {formatMonto(progreso.total)}{' '}
                  {progreso.moneda}
                </span>
              </div>
            );
          })}
        </div>
      );
    },
  },
];

const RANKING_COLUMNS: ColumnDef<ParticipanteRanking, unknown>[] = [
  { accessorKey: 'nombreBarco', header: 'Barco' },
  { accessorKey: 'idCuenta', header: 'ID de cuenta' },
  { accessorKey: 'valor', header: 'Valor' },
];

interface RaffleParticipantsTableProps {
  data: SorteoParticipantesResponse;
  emptyMessage?: string;
}

export function RaffleParticipantsTable({
  data,
  emptyMessage = 'Todavía no hay participantes habilitados.',
}: RaffleParticipantsTableProps) {
  if (data.tipo === 'TICKETS') {
    return (
      <DataTable
        data={data.participantes}
        columns={TICKETS_COLUMNS}
        fileName="participantes"
        emptyMessage={emptyMessage}
      />
    );
  }
  if (data.tipo === 'RANKING') {
    return (
      <DataTable
        data={data.participantes}
        columns={RANKING_COLUMNS}
        fileName="participantes"
        emptyMessage={emptyMessage}
      />
    );
  }
  return (
    <DataTable
      data={data.participantes}
      columns={AZAR_COLUMNS}
      fileName="participantes"
      emptyMessage={emptyMessage}
    />
  );
}
