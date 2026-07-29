import * as Dialog from '@radix-ui/react-dialog';
import styles from './WinnerCelebrationModal.module.scss';

interface WinnerCelebrationModalProps {
  open: boolean;
  premioNombre: string;
  barcoNombre: string;
  idCuenta: string;
  onClose: () => void;
}

const POSICIONES_CANON = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const;

export function WinnerCelebrationModal({
  open,
  premioNombre,
  barcoNombre,
  idCuenta,
  onClose,
}: WinnerCelebrationModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.content}>
          <Dialog.Title className={styles.title}>🎉 ¡Tenemos ganador! 🎉</Dialog.Title>

          <div className={styles.arena} data-testid="arena-canones">
            {POSICIONES_CANON.map((posicion) => (
              <div
                key={posicion}
                className={`${styles.canon} ${styles[posicion]}`}
                aria-hidden="true"
              >
                <div className={styles.bala} />
              </div>
            ))}
            <p className={styles.ganadorNombre}>{barcoNombre}</p>
          </div>

          <Dialog.Description className={styles.description}>
            <strong>{barcoNombre}</strong> ({idCuenta}) ganó <strong>{premioNombre}</strong>
          </Dialog.Description>

          <button type="button" className="btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
