import { API_URL } from '../../lib/api';
import { getToken } from '../../lib/session';
import { RoleRedirect } from '../../components/RoleRedirect/RoleRedirect';
import styles from './LoginPage.module.scss';

export function LoginPage() {
  if (getToken()) {
    return <RoleRedirect />;
  }

  return (
    <div className={styles.wrapper}>
      <h1 className={styles.title}>Clanes</h1>
      <p className={styles.subtitle}>Gestión de clan</p>
      <a className={styles.googleButton} href={`${API_URL}/auth/google`}>
        Continuar con Google
      </a>
    </div>
  );
}
