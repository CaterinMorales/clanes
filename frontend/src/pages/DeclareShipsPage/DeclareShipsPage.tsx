import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createShips, fetchMyShips } from '../../features/ships/api';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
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

export function DeclareShipsPage() {
  const queryClient = useQueryClient();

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
                </div>
              ))}
            </div>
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
              className={styles.removeButton}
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
            onClick={() => append({ idCuenta: '', nombre: '' })}
          >
            Agregar barco
          </button>
          <button
            type="submit"
            className={styles.submitButton}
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
