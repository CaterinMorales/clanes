import type { ReactNode } from 'react';
import styles from './Alert.module.scss';

export type AlertVariant = 'success' | 'error' | 'info';

const ICONS: Record<AlertVariant, string> = {
  success: '✓',
  error: '⚠',
  info: '⚓',
};

interface AlertProps {
  variant: AlertVariant;
  children: ReactNode;
}

export function Alert({ variant, children }: AlertProps) {
  return (
    <div className={`${styles.alert} ${styles[variant]}`}>
      <span aria-hidden="true" className={styles.icon}>
        {ICONS[variant]}
      </span>
      <span>{children}</span>
    </div>
  );
}
