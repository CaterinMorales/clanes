import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  createShips,
  deleteMyShip,
  fetchMyShips,
  updateMyShip,
  uploadShipImage,
} from '../../features/ships/api';
import type { MyShip } from '../../types/ship';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import styles from './DeclareShipsPage.module.scss';

const shipSchema = z.object({
  idCuenta: z
    .string()
    .trim()
    .min(1, 'Ingresá el ID de cuenta.')
    .regex(/^\d{1,15}$/, 'El ID de cuenta debe ser numérico, de máximo 15 dígitos.'),
  nombre: z.string().trim().min(1, 'Ingresá el nombre del barco.'),
});

const formSchema = z.object({
  ships: z.array(shipSchema).min(1, 'Agregá al menos un barco.'),
});

type FormValues = z.infer<typeof formSchema>;
type EditFormValues = z.infer<typeof shipSchema>;

function EditShipForm({
  ship,
  onDone,
}: {
  ship: MyShip;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditFormValues>({
    resolver: zodResolver(shipSchema),
    defaultValues: { idCuenta: ship.idCuenta, nombre: ship.nombreBarco },
  });

  const mutation = useMutation({
    mutationFn: (values: EditFormValues) => updateMyShip(ship.id, values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ships-me'] });
      void queryClient.invalidateQueries({ queryKey: ['players'] });
      onDone();
    },
  });

  return (
    <form
      className={styles.editForm}
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
    >
      <div className={styles.field}>
        <label htmlFor={`edit-idCuenta-${ship.id}`}>ID de cuenta</label>
        <input
          id={`edit-idCuenta-${ship.id}`}
          inputMode="numeric"
          {...register('idCuenta')}
        />
        {errors.idCuenta && (
          <span className={styles.error}>{errors.idCuenta.message}</span>
        )}
      </div>
      <div className={styles.field}>
        <label htmlFor={`edit-nombre-${ship.id}`}>Nombre del barco</label>
        <input id={`edit-nombre-${ship.id}`} {...register('nombre')} />
        {errors.nombre && (
          <span className={styles.error}>{errors.nombre.message}</span>
        )}
      </div>
      <div className={styles.cardActions}>
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancelar
        </button>
      </div>
      {mutation.isError && (
        <Alert variant="error">
          {mutation.error instanceof ApiError
            ? mutation.error.message
            : 'No se pudo editar el barco.'}
        </Alert>
      )}
    </form>
  );
}

export function DeclareShipsPage() {
  const queryClient = useQueryClient();
  const [editingShipId, setEditingShipId] = useState<string | null>(null);

  const myShipsQuery = useQuery({
    queryKey: ['ships-me'],
    queryFn: fetchMyShips,
    retry: false,
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { ships: [{ idCuenta: '', nombre: '' }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'ships' });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => createShips(values.ships),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ships-me'] });
      void queryClient.invalidateQueries({ queryKey: ['players'] });
      void queryClient.invalidateQueries({ queryKey: ['design-pending'] });
      reset({ ships: [{ idCuenta: '', nombre: '' }] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (shipId: string) => deleteMyShip(shipId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ships-me'] });
      void queryClient.invalidateQueries({ queryKey: ['players'] });
    },
  });

  const uploadImageMutation = useMutation({
    mutationFn: ({ shipId, imagen }: { shipId: string; imagen: File }) =>
      uploadShipImage(shipId, imagen),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ships-me'] });
      void queryClient.invalidateQueries({ queryKey: ['players'] });
    },
  });

  const misBarcos = myShipsQuery.data ?? [];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Mis barcos</h1>
      </header>

      {myShipsQuery.isSuccess && (
        <section className={styles.myShipsSection}>
          {misBarcos.length === 0 ? (
            <p className={styles.message}>
              Todavía no declaraste ningún barco.
            </p>
          ) : (
            <div className={styles.shipsGrid}>
              {misBarcos.map((ship) => (
                <div key={ship.id} className={styles.shipCard}>
                  {editingShipId === ship.id ? (
                    <EditShipForm
                      ship={ship}
                      onDone={() => setEditingShipId(null)}
                    />
                  ) : (
                    <>
                      {ship.imagenUrl ? (
                        <img
                          src={ship.imagenUrl}
                          alt={`Imagen de ${ship.nombreBarco}`}
                          className={styles.shipImage}
                        />
                      ) : (
                        <div className={styles.shipImagePlaceholder}>
                          Sin imagen
                        </div>
                      )}
                      <label className={styles.uploadImageLabel}>
                        {uploadImageMutation.isPending &&
                        uploadImageMutation.variables?.shipId === ship.id
                          ? 'Subiendo…'
                          : 'Cambiar imagen'}
                        <input
                          type="file"
                          accept="image/*"
                          aria-label={`Subir imagen para ${ship.nombreBarco}`}
                          disabled={uploadImageMutation.isPending}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              uploadImageMutation.mutate({
                                shipId: ship.id,
                                imagen: file,
                              });
                            }
                            event.target.value = '';
                          }}
                        />
                      </label>
                      <p className={styles.shipName}>{ship.nombreBarco}</p>
                      <p className={styles.shipMeta}>
                        ID de cuenta: {ship.idCuenta}
                      </p>
                      <p className={styles.shipMeta}>
                        Nivel de mapa: {ship.nivelMapa}
                      </p>
                      <ul className={styles.shipFlags}>
                        <li>Full cañones: {ship.fullCanones ? 'Sí' : 'No'}</li>
                        <li>Full mástiles: {ship.fullMastiles ? 'Sí' : 'No'}</li>
                        <li>
                          Full cubiertas oro: {ship.fullCubiertasOro ? 'Sí' : 'No'}
                        </li>
                        <li>
                          Full cubiertas perlas:{' '}
                          {ship.fullCubiertasPerlas ? 'Sí' : 'No'}
                        </li>
                      </ul>
                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setEditingShipId(ship.id)}
                        >
                          Editar
                        </button>
                        <ConfirmDialog
                          trigger={
                            <button
                              type="button"
                              className="btn-danger"
                              disabled={deleteMutation.isPending}
                            >
                              Eliminar
                            </button>
                          }
                          title="Eliminar cuenta"
                          description={`¿Seguro que querés eliminar "${ship.nombreBarco}"?`}
                          confirmLabel="Eliminar"
                          variant="danger"
                          onConfirm={() => deleteMutation.mutate(ship.id)}
                        />
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
          {deleteMutation.isError && (
            <Alert variant="error">
              {deleteMutation.error instanceof ApiError
                ? deleteMutation.error.message
                : 'No se pudo eliminar la cuenta.'}
            </Alert>
          )}
        </section>
      )}

      <header className={styles.header}>
        <h2>Declarar {misBarcos.length > 0 ? 'otro' : 'tu(s)'} barco(s)</h2>
      </header>

      <p className={styles.message}>
        Indicá el ID de cuenta del juego y el nombre del barco para cada
        cuenta que quieras asociar. Podés agregar más de una.
      </p>

      <form onSubmit={handleSubmit((values) => mutation.mutate(values))}>
        {fields.map((field, index) => (
          <div className={styles.row} key={field.id}>
            <div className={styles.field}>
              <label htmlFor={`idCuenta-${index}`}>ID de cuenta</label>
              <input
                id={`idCuenta-${index}`}
                inputMode="numeric"
                {...register(`ships.${index}.idCuenta`)}
              />
              {errors.ships?.[index]?.idCuenta && (
                <span className={styles.error}>
                  {errors.ships[index]?.idCuenta?.message}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor={`nombre-${index}`}>Nombre del barco</label>
              <input
                id={`nombre-${index}`}
                {...register(`ships.${index}.nombre`)}
              />
              {errors.ships?.[index]?.nombre && (
                <span className={styles.error}>
                  {errors.ships[index]?.nombre?.message}
                </span>
              )}
            </div>

            <button
              type="button"
              className={`btn-secondary ${styles.removeButton}`}
              onClick={() => remove(index)}
              disabled={fields.length === 1}
            >
              Quitar
            </button>
          </div>
        ))}

        {errors.ships?.root && (
          <p className={styles.error}>{errors.ships.root.message}</p>
        )}

        <div className={styles.formActions}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => append({ idCuenta: '', nombre: '' })}
          >
            Agregar barco
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Guardando…' : 'Confirmar'}
          </button>
        </div>

        {mutation.isSuccess && (
          <Alert variant="success">
            Registramos tu(s) barco(s). Tu solicitud de ingreso está pendiente
            de aprobación por un administrador del clan.
          </Alert>
        )}

        {mutation.isError && (
          <Alert variant="error">
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo guardar. Intentá de nuevo.'}
          </Alert>
        )}
      </form>
    </div>
  );
}
