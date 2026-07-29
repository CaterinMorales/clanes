import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PendingApprovalNotice } from './PendingApprovalNotice';
import { clearToken } from '../../lib/session';

vi.mock('../../lib/session', () => ({
  clearToken: vi.fn(),
}));

const mockedClearToken = vi.mocked(clearToken);

function renderNotice() {
  return render(
    <MemoryRouter initialEntries={['/auth/callback']}>
      <Routes>
        <Route path="/auth/callback" element={<PendingApprovalNotice />} />
        <Route path="/" element={<div>LOGIN</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PendingApprovalNotice', () => {
  it('muestra el mensaje de acceso pendiente', () => {
    renderNotice();

    expect(
      screen.getByText('Acceso pendiente de aprobación'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/todavía no tiene acceso aprobado/),
    ).toBeInTheDocument();
  });

  it('el botón "Cerrar sesión" limpia el token y vuelve al login', async () => {
    const user = userEvent.setup();
    renderNotice();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(mockedClearToken).toHaveBeenCalled();
    expect(await screen.findByText('LOGIN')).toBeInTheDocument();
  });
});
