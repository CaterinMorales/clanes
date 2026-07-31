import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RaffleParticipantsTable } from './RaffleParticipantsTable';
import type { SorteoParticipantesResponse } from '../../types/raffle';

describe('RaffleParticipantsTable', () => {
  it('renderiza columnas de barco/tickets/progreso para TICKETS', () => {
    const data: SorteoParticipantesResponse = {
      tipo: 'TICKETS',
      participantes: [
        {
          shipId: 'ship-1',
          nombreBarco: 'chilenita',
          idCuenta: '3027',
          tickets: 3,
          faltanParaProximoTicket: [],
          progresoProximoTicket: [
            { moneda: 'ORO', actual: 5_000_000, total: 15_000_000 },
          ],
        },
      ],
    };

    render(<RaffleParticipantsTable data={data} />);

    expect(screen.getByText('chilenita')).toBeInTheDocument();
    expect(screen.getByText('3027')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText(/5\.000\.000 \/ 15\.000\.000 ORO/)).toBeInTheDocument();
  });

  it('renderiza columna de valor para RANKING', () => {
    const data: SorteoParticipantesResponse = {
      tipo: 'RANKING',
      participantes: [
        { shipId: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027', valor: 7 },
      ],
    };

    render(<RaffleParticipantsTable data={data} />);

    expect(screen.getByText('chilenita')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('renderiza solo barco/ID de cuenta para AZAR', () => {
    const data: SorteoParticipantesResponse = {
      tipo: 'AZAR',
      participantes: [
        { shipId: 'ship-1', nombreBarco: 'chilenita', idCuenta: '3027' },
      ],
    };

    render(<RaffleParticipantsTable data={data} />);

    expect(screen.getByText('chilenita')).toBeInTheDocument();
    expect(screen.getByText('3027')).toBeInTheDocument();
  });

  it('muestra el mensaje vacío cuando no hay participantes', () => {
    const data: SorteoParticipantesResponse = { tipo: 'AZAR', participantes: [] };

    render(<RaffleParticipantsTable data={data} emptyMessage="Sin datos." />);

    expect(screen.getByText('Sin datos.')).toBeInTheDocument();
  });
});
