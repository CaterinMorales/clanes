import { useNavigate } from 'react-router-dom';
import { clearToken } from '../../lib/session';
import styles from './PendingApprovalNotice.module.scss';

export function PendingApprovalNotice() {
  const navigate = useNavigate();

  return (
    <div className={styles.wrapper}>
      <h1 className={styles.title}>Acceso pendiente de aprobación</h1>
      <p className={styles.message}>
        Tu cuenta fue creada, pero todavía no tiene acceso aprobado. Avisale a
        un administrador del clan para que apruebe tu ingreso.
      </p>
      <button
        type="button"
        className={styles.logoutButton}
        onClick={() => {
          clearToken();
          navigate('/', { replace: true });
        }}
      >
        Cerrar sesión
      </button>
    </div>
  );
}
