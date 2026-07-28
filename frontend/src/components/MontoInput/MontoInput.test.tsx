import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MontoInput } from './MontoInput';

function ControlledMontoInput({ initial = NaN }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  return (
    <MontoInput aria-label="Monto" value={value} onChange={setValue} />
  );
}

describe('MontoInput', () => {
  it('formatea con separador de miles mientras se escribe', async () => {
    const user = userEvent.setup();
    render(<ControlledMontoInput />);

    const input = screen.getByLabelText('Monto');
    await user.type(input, '100000');

    expect(input).toHaveValue('100.000');
  });

  it('expone el valor numérico crudo, no el texto formateado', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Wrapper() {
      const [value, setValue] = useState(NaN);
      return (
        <MontoInput
          aria-label="Monto"
          value={value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
      );
    }

    render(<Wrapper />);
    const input = screen.getByLabelText('Monto');
    await user.type(input, '100000');

    expect(onChange).toHaveBeenLastCalledWith(100000);
  });

  it('permite editar decimales con coma', async () => {
    const user = userEvent.setup();
    render(<ControlledMontoInput />);

    const input = screen.getByLabelText('Monto');
    await user.type(input, '1500,5');

    expect(input).toHaveValue('1.500,5');
  });

  it('permite borrar dígitos del medio y seguir escribiendo', async () => {
    const user = userEvent.setup();
    render(<ControlledMontoInput />);

    const input: HTMLInputElement = screen.getByLabelText('Monto');
    await user.type(input, '150000');
    expect(input).toHaveValue('150.000');

    input.setSelectionRange(1, 2);
    await user.keyboard('[Backspace]');
    await user.keyboard('9');

    expect(input).toHaveValue('190.000');
  });

  it('muestra vacío cuando el valor inicial es NaN', () => {
    render(<ControlledMontoInput />);
    expect(screen.getByLabelText('Monto')).toHaveValue('');
  });
});
