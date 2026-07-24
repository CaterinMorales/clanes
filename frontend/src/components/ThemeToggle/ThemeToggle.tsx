import { useEffect, useState } from 'react';
import { applyTheme, getCurrentTheme } from '../../lib/theme';
import type { Theme } from '../../lib/theme';
import styles from './ThemeToggle.module.scss';

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => getCurrentTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-label="Cambiar tema"
      onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
