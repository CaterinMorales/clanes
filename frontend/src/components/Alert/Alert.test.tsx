import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Alert } from './Alert';

describe('Alert', () => {
  it('renderiza el mensaje como texto accesible junto a un ícono aria-hidden', () => {
    render(<Alert variant="error">No se pudo guardar.</Alert>);

    expect(screen.getByText('No se pudo guardar.')).toBeInTheDocument();
    const icon = screen.getByText('⚠');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
  });

  it('muestra el ícono de éxito para la variante success', () => {
    render(<Alert variant="success">Guardado con éxito.</Alert>);

    expect(screen.getByText('✓')).toBeInTheDocument();
    expect(screen.getByText('Guardado con éxito.')).toBeInTheDocument();
  });

  it('muestra el ícono de info para la variante info', () => {
    render(<Alert variant="info">Aviso neutro.</Alert>);

    expect(screen.getByText('⚓')).toBeInTheDocument();
  });
});
