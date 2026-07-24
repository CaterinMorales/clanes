import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeToggle } from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('alterna data-theme en <html> y lo persiste en localStorage al hacer click', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const user = userEvent.setup();
    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: /cambiar tema/i });

    await user.click(button);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');

    await user.click(button);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('al montar, aplica el tema actual (leído del atributo) a localStorage', () => {
    document.documentElement.setAttribute('data-theme', 'light');
    render(<ThemeToggle />);

    expect(localStorage.getItem('theme')).toBe('light');
  });
});
