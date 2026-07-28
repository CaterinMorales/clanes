import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createReturn } from '../../features/returns/api';
import type { Moneda } from '../../types/donation';
import { ApiError } from '../../lib/api';
import { Alert } from '../../components/Alert/Alert';
import styles from './ReturnsPage.module.scss';

interface ReturnRowFormProps {
  shipId: string;
  barco: string;
}

export function ReturnRowForm({ shipId, barco }: ReturnRowFormProps) {
  const queryClient = useQueryClient();
  const [monto, setMonto] = useState('');
  const [moneda, setMoneda] = useState<Moneda>('ORO');

  const mutation = useMutation({
    mutationFn: createReturn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['returns-summary'] });
      setMonto('');
    },
  });

  return (
    <form
      className={styles.rowForm}
      onSubmit={(event) => {
        event.preventDefault();
        const montoNumero = Number(monto);
        if (montoNumero > 0) {
          mutation.mutate({ shipId, monto: montoNumero, moneda });
        }
      }}
    >
      <input
        type="number"
        step="0.01"
        min="0"
        placeholder="Monto"
        aria-label={`Monto a retornar a ${barco}`}
        value={monto}
        onChange={(event) => setMonto(event.target.value)}
        className={styles.rowInput}
      />
      <select
        aria-label={`Moneda a retornar a ${barco}`}
        value={moneda}
        onChange={(event) => setMoneda(event.target.value as Moneda)}
        className={styles.rowSelect}
      >
        <option value="ORO">Oro</option>
        <option value="PERLAS">Perlas</option>
      </select>
      <button type="submit" className="btn-primary" disabled={mutation.isPending}>
        {mutation.isPending ? 'Guardando…' : 'Registrar retorno'}
      </button>
      {mutation.isError && (
        <Alert variant="error">
          {mutation.error instanceof ApiError
            ? mutation.error.message
            : 'No se pudo registrar el retorno.'}
        </Alert>
      )}
    </form>
  );
}
