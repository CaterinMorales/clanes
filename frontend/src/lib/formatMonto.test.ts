import { describe, expect, it } from 'vitest';
import { formatMonto } from './formatMonto';

describe('formatMonto', () => {
  it('formatea un entero grande con separador de miles', () => {
    expect(formatMonto(150000000)).toBe('150.000.000');
  });

  it('formatea cero', () => {
    expect(formatMonto(0)).toBe('0');
  });

  it('formatea con decimales usando coma', () => {
    expect(formatMonto(1500.5)).toBe('1.500,5');
  });

  it('acepta un string numérico', () => {
    expect(formatMonto('1500')).toBe('1.500');
  });

  it('devuelve vacío para un valor no numérico', () => {
    expect(formatMonto(NaN)).toBe('');
  });
});
