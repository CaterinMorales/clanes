import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import { useState } from 'react';

interface Row {
  id: number;
  nombre: string;
}

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: 'id', header: 'ID' },
  { accessorKey: 'nombre', header: 'Nombre' },
];

function buildRows(count: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    nombre: `Jugador ${index + 1}`,
  }));
}

describe('DataTable', () => {
  it('con más filas que el tamaño de página, solo renderiza la primera página (20 por defecto)', () => {
    render(<DataTable data={buildRows(25)} columns={columns} />);

    expect(screen.getByText('Jugador 1')).toBeInTheDocument();
    expect(screen.getByText('Jugador 20')).toBeInTheDocument();
    expect(screen.queryByText('Jugador 21')).not.toBeInTheDocument();
  });

  it('el botón "Siguiente" avanza a la página con los registros restantes', async () => {
    const user = userEvent.setup();
    render(<DataTable data={buildRows(25)} columns={columns} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByText('Jugador 21')).toBeInTheDocument();
    expect(screen.getByText('Jugador 25')).toBeInTheDocument();
    expect(screen.queryByText('Jugador 1')).not.toBeInTheDocument();
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
  });

  it('con menos filas que el tamaño de página, no deshabilita innecesariamente y muestra todo en una sola página', () => {
    render(<DataTable data={buildRows(5)} columns={columns} />);

    expect(screen.getByText('Página 1 de 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('al recibir una nueva referencia de `data` (ej. tras guardar una edición y refetchear), no vuelve a la página 1', async () => {
    function Harness() {
      const [data, setData] = useState(buildRows(25));
      return (
        <>
          <button
            type="button"
            onClick={() => setData([...data])}
          >
            Simular refetch
          </button>
          <DataTable data={data} columns={columns} />
        </>
      );
    }

    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simular refetch' }));

    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByText('Jugador 21')).toBeInTheDocument();
  });

  it('al cambiar el buscador global, sí vuelve a la página 1 (comportamiento intencional)', async () => {
    const user = userEvent.setup();
    render(<DataTable data={buildRows(25)} columns={columns} />);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Buscar...'), 'Jugador 1');

    expect(screen.getByText(/Página 1 de/)).toBeInTheDocument();
  });
});
