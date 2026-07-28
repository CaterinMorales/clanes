import { describe, expect, it } from 'vitest';
import { buildConicGradient, computeTargetRotation } from './RouletteWheel.utils';
import type { RouletteSegment } from './RouletteWheel.utils';

describe('RouletteWheel.utils', () => {
  describe('buildConicGradient', () => {
    it('devuelve "transparent" si no hay segmentos', () => {
      expect(buildConicGradient([], ['#fff'])).toBe('transparent');
    });

    it('divide el círculo proporcionalmente al peso de cada segmento', () => {
      const segments: RouletteSegment[] = [
        { id: 'a', label: 'A', weight: 1 },
        { id: 'b', label: 'B', weight: 3 },
      ];

      const gradient = buildConicGradient(segments, ['red', 'blue']);

      expect(gradient).toBe('conic-gradient(red 0deg 90deg, blue 90deg 360deg)');
    });

    it('repite la paleta de colores si hay más segmentos que colores', () => {
      const segments: RouletteSegment[] = [
        { id: 'a', label: 'A', weight: 1 },
        { id: 'b', label: 'B', weight: 1 },
        { id: 'c', label: 'C', weight: 1 },
      ];

      const gradient = buildConicGradient(segments, ['red', 'blue']);

      expect(gradient).toBe(
        'conic-gradient(red 0deg 120deg, blue 120deg 240deg, red 240deg 360deg)',
      );
    });
  });

  describe('computeTargetRotation', () => {
    it('apunta al centro del segmento objetivo, sumando las vueltas extra', () => {
      const segments: RouletteSegment[] = [
        { id: 'a', label: 'A', weight: 1 },
        { id: 'b', label: 'B', weight: 1 },
      ];

      // "b" ocupa 180-360deg, su punto medio está en 270deg.
      const rotation = computeTargetRotation(segments, 'b', 2);

      expect(rotation).toBe(2 * 360 - 270);
    });

    it('respeta el peso de cada segmento al calcular el punto medio', () => {
      const segments: RouletteSegment[] = [
        { id: 'a', label: 'A', weight: 3 },
        { id: 'b', label: 'B', weight: 1 },
      ];

      // "a" ocupa 0-270deg, su punto medio está en 135deg.
      const rotation = computeTargetRotation(segments, 'a', 1);

      expect(rotation).toBe(1 * 360 - 135);
    });

    it('devuelve solo las vueltas extra si el id objetivo no existe', () => {
      const segments: RouletteSegment[] = [{ id: 'a', label: 'A', weight: 1 }];

      expect(computeTargetRotation(segments, 'inexistente', 3)).toBe(3 * 360);
    });
  });
});
