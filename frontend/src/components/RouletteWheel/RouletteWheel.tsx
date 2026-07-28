import { buildConicGradient, computeTargetRotation } from './RouletteWheel.utils';
import type { RouletteSegment } from './RouletteWheel.utils';
import styles from './RouletteWheel.module.scss';

const PALETTE = [
  '#C68B59',
  '#2A9D8F',
  '#A72636',
  '#1B263B',
  '#E63946',
  '#0D1B2A',
  '#EAE0D5',
  '#A39A8B',
];

interface RouletteWheelProps {
  segments: RouletteSegment[];
  spinning: boolean;
  durationSeconds: number;
  targetId: string | null;
}

export function RouletteWheel({
  segments,
  spinning,
  durationSeconds,
  targetId,
}: RouletteWheelProps) {
  const rotation =
    spinning && targetId ? computeTargetRotation(segments, targetId) : 0;

  return (
    <div className={styles.wrapper}>
      <div className={styles.pointer} aria-hidden="true" />
      <div
        className={styles.wheel}
        role="img"
        aria-label="Ruleta de sorteo"
        style={{
          background: buildConicGradient(segments, PALETTE),
          transform: `rotate(${rotation}deg)`,
          transitionDuration: spinning ? `${durationSeconds}s` : '0s',
        }}
      />
      <ul className={styles.legend}>
        {segments.map((segment, index) => (
          <li key={segment.id}>
            <span
              className={styles.swatch}
              aria-hidden="true"
              style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
            />
            {segment.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
