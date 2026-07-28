import { useCurrentUser } from '../../hooks/useCurrentUser';
import { ApiError } from '../../lib/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove } from '../../lib/roles';
import { AdminDonationForm } from './AdminDonationForm';
import { RequestDonationForm } from './RequestDonationForm';
import { PendingDonationsReview } from './PendingDonationsReview';
import { DonationsList } from './DonationsList';
import { MyPendingDonations } from './MyPendingDonations';
import styles from './DonationsPage.module.scss';

export function DonationsPage() {
  const currentUserQuery = useCurrentUser();

  const authError =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 401;
  const forbidden =
    currentUserQuery.error instanceof ApiError &&
    currentUserQuery.error.status === 403;

  if (authError) {
    clearToken();
    return <p className={styles.message}>Tu sesión expiró, volvé a loguearte.</p>;
  }

  if (forbidden) {
    return (
      <p className={styles.message}>
        Tu ingreso al clan todavía no fue aprobado por un administrador.
      </p>
    );
  }

  const isAdmin = isAdminOrAbove(currentUserQuery.data?.rol);

  return (
    <div className={isAdmin ? styles.wrapperWide : styles.wrapper}>
      <header className={styles.header}>
        <h1>{isAdmin ? 'Registrar donación' : 'Solicitar donación'}</h1>
      </header>

      {isAdmin ? <AdminDonationForm /> : <RequestDonationForm />}

      {!isAdmin && <MyPendingDonations />}

      {isAdmin && <PendingDonationsReview />}
      {isAdmin && <DonationsList />}
    </div>
  );
}
