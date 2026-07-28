import { describe, expect, it } from 'vitest';
import {
  formatMontoDisplay,
  mapCursorToFormatted,
  parseMontoValue,
  sanitizeMontoInput,
} from './MontoInput.utils';

describe('MontoInput.utils', () => {
  describe('sanitizeMontoInput', () => {
    it('deja solo dígitos si no hay coma', () => {
      expect(sanitizeMontoInput('1.500.000')).toBe('1500000');
    });

    it('conserva la primera coma como separador decimal', () => {
      expect(sanitizeMontoInput('1.500,5')).toBe('1500,5');
    });

    it('descarta comas adicionales', () => {
      expect(sanitizeMontoInput('1,5,0,0')).toBe('1,500');
    });

    it('ignora letras y otros símbolos', () => {
      expect(sanitizeMontoInput('abc123$%')).toBe('123');
    });

    it('quita ceros a la izquierda de la parte entera', () => {
      expect(sanitizeMontoInput('0150000')).toBe('150000');
    });

    it('conserva un único cero si es todo lo que hay', () => {
      expect(sanitizeMontoInput('00')).toBe('0');
    });

    it('conserva el cero entero al escribir un decimal menor a 1', () => {
      expect(sanitizeMontoInput('0,5')).toBe('0,5');
    });
  });

  describe('formatMontoDisplay', () => {
    it('formatea un entero grande con separador de miles', () => {
      expect(formatMontoDisplay('150000000')).toBe('150.000.000');
    });

    it('devuelve vacío para texto vacío', () => {
      expect(formatMontoDisplay('')).toBe('');
    });

    it('conserva la coma final mientras se escribe la parte decimal', () => {
      expect(formatMontoDisplay('1500,')).toBe('1.500,');
    });

    it('trunca la parte decimal a 2 dígitos', () => {
      expect(formatMontoDisplay('1500,5678')).toBe('1.500,56');
    });
  });

  describe('parseMontoValue', () => {
    it('devuelve NaN para texto vacío', () => {
      expect(parseMontoValue('')).toBeNaN();
    });

    it('parsea un entero', () => {
      expect(parseMontoValue('150000')).toBe(150000);
    });

    it('parsea con decimales', () => {
      expect(parseMontoValue('1500,5')).toBe(1500.5);
    });

    it('trata la parte entera vacía con coma como 0,x', () => {
      expect(parseMontoValue(',5')).toBe(0.5);
    });
  });

  describe('mapCursorToFormatted', () => {
    it('no desplaza el cursor si no hay separadores antes de él', () => {
      expect(mapCursorToFormatted('150', 3)).toBe(3);
    });

    it('desplaza el cursor al final tras cruzar el primer separador de miles', () => {
      expect(mapCursorToFormatted('1500', 4)).toBe(5);
    });

    it('no cuenta un separador que cae justo en el límite del cursor', () => {
      // "1234567" formateado es "1.234.567"; cursor tras escribir
      // los primeros 4 dígitos ("1234") debe quedar antes del segundo
      // punto, no después.
      expect(mapCursorToFormatted('1234567', 4)).toBe(5);
    });

    it('cuenta ambos separadores cuando el cursor está al final', () => {
      expect(mapCursorToFormatted('1234567', 7)).toBe(9);
    });
  });
});
