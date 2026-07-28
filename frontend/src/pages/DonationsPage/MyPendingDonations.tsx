import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  attachDonationEvidence,
  fetchMyDonations,
} from '../../features/donations/api';
import type { MyDonationRow } from '../../types/donation';
import { DataTable } from '../../components/DataTable/DataTable';
import { Alert } from '../../components/Alert/Alert';
import { ApiError } from '../../lib/api';
import { formatMonto } from '../../lib/formatMonto';
import styles from './DonationsPage.module.scss';

export function MyPendingDonations() {
  const queryClient = useQueryClient();

  const donationsQuery = useQuery({
    queryKey: ['my-donations'],
    queryFn: fetchMyDonations,
    retry: false,
  });

  const attachEvidenceMutation = useMutation({
    mutationFn: ({ id, evidencia }: { id: string; evidencia: File }) =>
      attachDonationEvidence(id, evidencia),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['my-donations'] }),
  });

  const pendientesSinEvidencia = (donationsQuery.data ?? []).filter(
    (donation) => donation.estado === 'PENDIENTE' && !donation.evidenciaUrl,
  );

  const columns: ColumnDef<MyDonationRow, unknown>[] = [
    {
      id: 'barco',
      header: 'Barco',
      cell: ({ row }) => `${row.original.barco} (${row.original.idCuenta})`,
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
    {
      id: 'evidencia',
      header: 'Evidencia',
      cell: ({ row }) => (
        <input
          type="file"
          accept="image/*"
          aria-label={`Subir evidencia para ${row.original.motivo}`}
          disabled={attachEvidenceMutation.isPending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              attachEvidenceMutation.mutate({ id: row.original.id, evidencia: file });
            }
          }}
        />
      ),
    },
  ];

  if (!donationsQuery.data) {
    return null;
  }

  return (
    <div className={styles.listSection}>
      <h2>Pendientes de tu parte</h2>
      <p className={styles.message}>
        Donaciones obligatorias o multas que te generó el clan. Subí acá una
        imagen como evidencia de pago para que un administrador la apruebe.
      </p>
      <DataTable
        data={pendientesSinEvidencia}
        columns={columns}
        fileName="donaciones-pendientes-de-mi-parte"
        emptyMessage="No tenés donaciones pendientes de tu parte."
      />
      {attachEvidenceMutation.isError && (
        <Alert variant="error">
          {attachEvidenceMutation.error instanceof ApiError
            ? attachEvidenceMutation.error.message
            : 'No se pudo subir la evidencia. Intentá de nuevo.'}
        </Alert>
      )}
    </div>
  );
}
