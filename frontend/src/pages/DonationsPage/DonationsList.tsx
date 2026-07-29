import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveDonation,
  fetchDonations,
  rejectDonation,
} from '../../features/donations/api';
import type { DonationRow, DonationType, DonationStatus } from '../../types/donation';
import { DataTable } from '../../components/DataTable/DataTable';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { EditDonationForm } from './EditDonationForm';
import { formatMonto } from '../../lib/formatMonto';
import styles from './DonationsPage.module.scss';

const TIPOS: DonationType[] = ['OPCIONAL', 'OBLIGATORIA', 'MULTA'];
const ESTADOS: DonationStatus[] = ['PENDIENTE', 'APROBADA', 'RECHAZADA'];

export function DonationsList() {
  const queryClient = useQueryClient();
  const [tipo, setTipo] = useState<DonationType | ''>('');
  const [estado, setEstado] = useState<DonationStatus | ''>('');
  const [motivos, setMotivos] = useState<Record<string, string>>({});

  const donationsQuery = useQuery({
    queryKey: ['donations', tipo, estado],
    queryFn: () =>
      fetchDonations({
        tipo: tipo || undefined,
        estado: estado || undefined,
      }),
    retry: false,
  });

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['donations'] });
    void queryClient.invalidateQueries({ queryKey: ['donations-pending'] });
  }

  const approveMutation = useMutation({
    mutationFn: approveDonation,
    onSuccess: invalidate,
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) =>
      rejectDonation(id, motivo),
    onSuccess: invalidate,
  });

  const columns: ColumnDef<DonationRow, unknown>[] = [
    { accessorKey: 'barco', header: 'Barco' },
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
    { accessorKey: 'estado', header: 'Estado' },
    {
      id: 'acciones',
      header: 'Acciones',
      cell: ({ row }) => {
        const donation = row.original;
        if (donation.estado !== 'PENDIENTE') {
          return null;
        }
        const motivo = motivos[donation.id] ?? '';
        return (
          <div className={styles.reviewActions}>
            <EditDonationForm donation={donation} />
            <ConfirmDialog
              trigger={
                <button type="button" className="btn-primary">
                  Aprobar
                </button>
              }
              title="Aprobar donación"
              description={`¿Confirmás aprobar esta donación de ${donation.barco}?`}
              confirmLabel="Aprobar"
              onConfirm={() => approveMutation.mutate(donation.id)}
            />
            <input
              type="text"
              placeholder="Motivo del rechazo…"
              value={motivo}
              className={styles.reviewMotivoInput}
              onChange={(event) =>
                setMotivos((prev) => ({
                  ...prev,
                  [donation.id]: event.target.value,
                }))
              }
            />
            <ConfirmDialog
              trigger={
                <button
                  type="button"
                  className="btn-danger"
                  disabled={!motivo.trim()}
                >
                  Rechazar
                </button>
              }
              title="Rechazar donación"
              description={`¿Confirmás rechazar esta donación de ${donation.barco}? Motivo: "${motivo}"`}
              confirmLabel="Rechazar"
              variant="danger"
              onConfirm={() =>
                rejectMutation.mutate({ id: donation.id, motivo })
              }
            />
          </div>
        );
      },
    },
  ];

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
