import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { NavLink, useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove, isSuperAdmin } from '../../lib/roles';
import { NotificationsBell } from '../NotificationsBell/NotificationsBell';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';
import { Logo } from '../Logo/Logo';
import styles from './Sidebar.module.scss';

interface NavItem {
  to: string;
  label: string;
}

const ADMIN_ITEMS: NavItem[] = [
  { to: '/inicio', label: 'Inicio' },
  { to: '/admin/pendientes', label: 'Solicitudes pendientes' },
  { to: '/barcos', label: 'Mis barcos' },
  { to: '/jugadores', label: 'Jugadores del clan' },
  { to: '/donaciones', label: 'Donaciones' },
  { to: '/reglas-donacion', label: 'Reglas de donación' },
  { to: '/multas', label: 'Multas' },
  { to: '/mis-donaciones', label: 'Mi historial de donaciones' },
  { to: '/eventos', label: 'Eventos y diseños' },
  { to: '/enemigos', label: 'Enemigos' },
  { to: '/retornos', label: 'Retornos' },
];

const JUGADOR_ITEMS: NavItem[] = [
  { to: '/inicio', label: 'Inicio' },
  { to: '/barcos', label: 'Mis barcos' },
  { to: '/jugadores', label: 'Jugadores del clan' },
  { to: '/donaciones', label: 'Donaciones' },
  { to: '/mis-donaciones', label: 'Mi historial de donaciones' },
  { to: '/eventos', label: 'Eventos y diseños' },
  { to: '/enemigos', label: 'Enemigos' },
];

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();

  const items = isAdminOrAbove(user?.rol) ? ADMIN_ITEMS : JUGADOR_ITEMS;
  const navItems = isSuperAdmin(user?.rol)
    ? [...items, { to: '/permisos', label: 'Gestión de permisos' }]
    : items;

  function handleLogout() {
    clearToken();
    navigate('/', { replace: true });
  }

  const navContent = (
    <nav className={styles.nav}>
      <div className={styles.brandRow}>
        <p className={styles.brand}>
          <Logo size={26} />
          Clanes
        </p>
        <div className={styles.brandActions}>
          <ThemeToggle />
          <NotificationsBell />
        </div>
      </div>
      <ul className={styles.list}>
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                isActive ? styles.linkActive : styles.link
              }
              onClick={() => setOpen(false)}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <button type="button" className={styles.logout} onClick={handleLogout}>
        Cerrar sesión
      </button>
    </nav>
  );

  return (
    <>
      <div className={styles.desktopSidebar}>{navContent}</div>

      <div className={styles.mobileBar}>
        <span className={styles.mobileBrand}>
          <Logo size={22} />
          Clanes
        </span>
        <div className={styles.mobileActions}>
          <ThemeToggle />
          <NotificationsBell />
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className={styles.menuButton}
                aria-label="Abrir menú"
              >
                ☰
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className={styles.overlay} />
              <Dialog.Content className={styles.drawer}>
                <Dialog.Title className={styles.visuallyHidden}>
                  Menú de navegación
                </Dialog.Title>
                {navContent}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </>
  );
}
