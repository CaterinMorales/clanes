import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { createShips } from '../../features/ships/api';
import { clearToken } from '../../lib/session';
import { ApiError } from '../../lib/api';
import { useNavigate } from 'react-router-dom';
import styles from './DeclareShipsPage.module.scss';

const shipSchema = z.object({
  idCuenta: z.string().trim().min(1, 'Ingresá el ID de cuenta.'),
  nombre: z.string().trim().min(1, 'Ingresá el nombre del barco.'),
});

const formSchema = z.object({
  ships: z.array(shipSchema).min(1, 'Agregá al menos un barco.'),
});

type FormValues = z.infer<typeof formSchema>;

export function DeclareShipsPage() {
  const navigate = useNavigate();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { ships: [{ idCuenta: '', nombre: '' }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'ships' });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => createShips(values.ships),
  });

  function handleLogout() {
    clearToken();
    navigate('/', { replace: true });
  }

  if (mutation.isSuccess) {
    return (
      <div className={styles.wrapper}>
        <h1>¡Listo!</h1>
        <p className={styles.message}>
          Registramos tu(s) barco(s). Tu solicitud de ingreso está pendiente
          de aprobación por un administrador del clan.
        </p>
        <button type="button" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>Declará tu(s) barco(s)</h1>
        <button type="button" onClick={handleLogout}>
          Cerrar sesión
        </button>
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

        {mutation.isError && (
          <p className={styles.error}>
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : 'No se pudo guardar. Intentá de nuevo.'}
          </p>
        )}
      </form>
    </div>
  );
}
