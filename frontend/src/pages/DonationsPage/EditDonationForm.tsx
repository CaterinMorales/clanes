import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchPlayers } from '../../features/players/api';
import { updateDonation } from '../../features/donations/api';
import type { DonationRow } from '../../types/donation';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import { MontoInput } from '../../components/MontoInput/MontoInput';
import styles from './DonationsPage.module.scss';

const editSchema = z.object({
  shipId: z.string().min(1, 'Elegí un barco.'),
  monto: z.number().positive('El monto debe ser mayor a 0.'),
  moneda: z.enum(['ORO', 'PERLAS']),
  motivo: z.string().trim().min(1, 'Ingresá el motivo.'),
});

type FormValues = z.infer<typeof editSchema>;

interface EditDonationFormProps {
  donation: DonationRow;
}

export function EditDonationForm({ donation }: EditDonationFormProps) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const playersQuery = useQuery({
    queryKey: ['players'],
    queryFn: fetchPlayers,
    retry: false,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      shipId: donation.shipId,
      monto: Number(donation.monto),
      moneda: donation.moneda as FormValues['moneda'],
      motivo: donation.motivo,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        shipId: donation.shipId,
        monto: Number(donation.monto),
        moneda: donation.moneda as FormValues['moneda'],
        motivo: donation.motivo,
      });
    }
  }, [open, donation, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => updateDonation(donation.id, values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['donations'] });
      void queryClient.invalidateQueries({ queryKey: ['donations-pending'] });
      setOpen(false);
    },
  });

  const barcos = playersQuery.data ?? [];

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="btn-secondary">
          Editar
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.editDialog}>
          <Dialog.Title>Editar donación</Dialog.Title>

          <form
            onSubmit={handleSubmit((values) => mutation.mutate(values))}
            className={styles.form}
          >
            <div className={styles.field}>
              <label htmlFor="edit-shipId">Barco</label>
              <select id="edit-shipId" {...register('shipId')}>
                <option value="">Seleccioná un barco…</option>
                {barcos.map((barco) => (
                  <option key={barco.id} value={barco.id}>
                    {barco.nombreBarco} ({barco.idCuenta})
                  </option>
                ))}
              </select>
              {errors.shipId && (
                <span className={styles.error}>{errors.shipId.message}</span>
              )}
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="edit-monto">Monto</label>
                <Controller
                  control={control}
                  name="monto"
                  render={({ field }) => (
                    <MontoInput
                      id="edit-monto"
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.monto && (
                  <span className={styles.error}>{errors.monto.message}</span>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="edit-moneda">Moneda</label>
                <select id="edit-moneda" {...register('moneda')}>
                  <option value="ORO">Oro</option>
                  <option value="PERLAS">Perlas</option>
                </select>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="edit-motivo">Motivo</label>
              <input id="edit-motivo" {...register('motivo')} />
              {errors.motivo && (
                <span className={styles.error}>{errors.motivo.message}</span>
              )}
            </div>

            <div className={styles.dialogActions}>
              <Dialog.Close asChild>
                <button type="button" className="btn-secondary">
                  Cancelar
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className="btn-primary"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>

            {mutation.isError && (
              <Alert variant="error">
                {mutation.error instanceof ApiError
                  ? mutation.error.message
                  : 'No se pudo guardar los cambios. Intentá de nuevo.'}
              </Alert>
            )}
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
