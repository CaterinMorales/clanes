import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WinnerCelebrationModal } from './WinnerCelebrationModal';

describe('WinnerCelebrationModal', () => {
  it('muestra el ganador y el premio cuando está abierto', () => {
    render(
      <WinnerCelebrationModal
        open
        premioNombre="Cofre legendario"
        barcoNombre="chilenita"
        idCuenta="3027"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('🎉 ¡Tenemos ganador! 🎉')).toBeInTheDocument();
    expect(screen.getAllByText('chilenita').length).toBeGreaterThan(0);
    expect(screen.getByText('3027', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Cofre legendario')).toBeInTheDocument();
  });

  it('muestra los cañones alrededor del ganador', () => {
    render(
      <WinnerCelebrationModal
        open
        premioNombre="Cofre legendario"
        barcoNombre="chilenita"
        idCuenta="3027"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByTestId('arena-canones').children).toHaveLength(5);
  });

  it('no se muestra cuando open es false', () => {
    render(
      <WinnerCelebrationModal
        open={false}
        premioNombre="Cofre legendario"
        barcoNombre="chilenita"
        idCuenta="3027"
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByText('🎉 ¡Tenemos ganador! 🎉')).not.toBeInTheDocument();
  });

  it('llama a onClose al hacer click en "Cerrar"', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <WinnerCelebrationModal
        open
        premioNombre="Cofre legendario"
        barcoNombre="chilenita"
        idCuenta="3027"
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onClose).toHaveBeenCalled();
  });
});
