import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { fetchDonations } from '../../features/donations/api';
import type { DonationRow, DonationType, DonationStatus } from '../../types/donation';
import { DataTable } from '../../components/DataTable/DataTable';
import styles from './DonationsPage.module.scss';

const TIPOS: DonationType[] = ['OPCIONAL', 'OBLIGATORIA', 'MULTA'];
const ESTADOS: DonationStatus[] = ['PENDIENTE', 'APROBADA', 'RECHAZADA'];

const columns: ColumnDef<DonationRow, unknown>[] = [
  { accessorKey: 'jugador', header: 'Jugador' },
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
];

export function DonationsList() {
  const [tipo, setTipo] = useState<DonationType | ''>('');
  const [estado, setEstado] = useState<DonationStatus | ''>('');

  const donationsQuery = useQuery({
    queryKey: ['donations', tipo, estado],
    queryFn: () =>
      fetchDonations({
        tipo: tipo || undefined,
        estado: estado || undefined,
      }),
    retry: false,
  });

  return (
    <div className={styles.listSection}>
      <h2>Donaciones del clan</h2>

      <div className={styles.filters}>
        <div className={styles.field}>
          <label htmlFor="filtro-tipo">Tipo</label>
          <select
            id="filtro-tipo"
            value={tipo}
            onChange={(event) =>
              setTipo(event.target.value as DonationType | '')
            }
          >
            <option value="">Todos</option>
            {TIPOS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="filtro-estado">Estado</label>
          <select
            id="filtro-estado"
            value={estado}
            onChange={(event) =>
              setEstado(event.target.value as DonationStatus | '')
            }
          >
            <option value="">Todos</option>
            {ESTADOS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      {donationsQuery.data && (
        <DataTable
          data={donationsQuery.data}
          columns={columns}
          fileName="donaciones"
          emptyMessage="No hay donaciones que coincidan con los filtros."
        />
      )}
    </div>
  );
}
