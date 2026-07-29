import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { fetchPendingUsers } from '../../features/users/api';
import { clearToken } from '../../lib/session';
import { isAdminOrAbove, isSuperAdmin } from '../../lib/roles';
import { NotificationsBell } from '../NotificationsBell/NotificationsBell';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';
import { Logo } from '../Logo/Logo';
import styles from './Sidebar.module.scss';

const POLL_INTERVAL_MS = 15000;
const SOLICITUDES_PENDIENTES_PATH = '/admin/pendientes';

interface NavLinkItem {
  to: string;
  label: string;
}

interface NavGroupItem {
  label: string;
  children: NavLinkItem[];
}

type NavItem = NavLinkItem | NavGroupItem;

function isNavGroup(item: NavItem): item is NavGroupItem {
  return 'children' in item;
}

const ADMIN_ITEMS: NavItem[] = [
  { to: '/inicio', label: 'Inicio' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/admin/pendientes', label: 'Solicitudes pendientes' },
  { to: '/barcos', label: 'Mis barcos' },
  { to: '/jugadores', label: 'Jugadores del clan' },
  {
    label: 'Donaciones',
    children: [
      { to: '/donaciones', label: 'Donaciones' },
      { to: '/retornos', label: 'Retornos' },
    ],
  },
  { to: '/reglas-donacion', label: 'Reglas de donación' },
  { to: '/multas', label: 'Multas' },
  { to: '/mis-donaciones', label: 'Mi historial de donaciones' },
  { to: '/eventos', label: 'Eventos y diseños' },
  { to: '/enemigos', label: 'Enemigos' },
  { to: '/sorteos', label: 'Sorteos' },
];

const JUGADOR_ITEMS: NavItem[] = [
  { to: '/inicio', label: 'Inicio' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/barcos', label: 'Mis barcos' },
  { to: '/jugadores', label: 'Jugadores del clan' },
  { to: '/donaciones', label: 'Donaciones' },
  { to: '/mis-donaciones', label: 'Mi historial de donaciones' },
  { to: '/eventos', label: 'Eventos y diseños' },
  { to: '/enemigos', label: 'Enemigos' },
  { to: '/sorteos', label: 'Sorteos' },
];

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const [toggledGroups, setToggledGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const navigate = useNavigate();
  const location = useLocation();
  const { data: user } = useCurrentUser();
  const isAdmin = isAdminOrAbove(user?.rol);

  const pendingUsersQuery = useQuery({
    queryKey: ['users', 'pending', 'count'],
    queryFn: fetchPendingUsers,
    refetchInterval: POLL_INTERVAL_MS,
    enabled: isAdmin,
    retry: false,
  });
  const pendingCount = pendingUsersQuery.data?.length ?? 0;

  const mostrarRacha =
    user?.estado === 'APROBADO' && (user?.rachaActual ?? 0) > 0;

  const items = isAdmin ? ADMIN_ITEMS : JUGADOR_ITEMS;
  const navItems = isSuperAdmin(user?.rol)
    ? [...items, { to: '/permisos', label: 'Gestión de permisos' }]
    : items;

  function isGroupActive(group: NavGroupItem) {
    return group.children.some((child) => child.to === location.pathname);
  }

  function isGroupExpanded(group: NavGroupItem) {
    return isGroupActive(group) !== toggledGroups.has(group.label);
  }

  function toggleGroup(label: string) {
    setToggledGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  }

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
        {navItems.map((item) => {
          if (isNavGroup(item)) {
            const isExpanded = isGroupExpanded(item);
            return (
              <li key={item.label}>
                <button
                  type="button"
                  className={styles.groupToggle}
                  aria-expanded={isExpanded}
                  onClick={() => toggleGroup(item.label)}
                >
                  <span>{item.label}</span>
                  <span className={styles.groupArrow}>
                    {isExpanded ? '▾' : '▸'}
                  </span>
                </button>
                {isExpanded && (
                  <ul className={styles.subList}>
                    {item.children.map((child) => (
                      <li key={child.to}>
                        <NavLink
                          to={child.to}
                          className={({ isActive }) =>
                            isActive ? styles.linkActive : styles.link
                          }
                          onClick={() => setOpen(false)}
                        >
                          <span>{child.label}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          }

          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  isActive ? styles.linkActive : styles.link
                }
                onClick={() => setOpen(false)}
              >
                <span>{item.label}</span>
                {item.to === SOLICITUDES_PENDIENTES_PATH && pendingCount > 0 && (
                  <>
                    {' '}
                    <span className={styles.badge}>{pendingCount}</span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
      {mostrarRacha && (
        <p className={styles.racha} aria-label="Racha de ingreso diario">
          🔥 {user?.rachaActual} día{user?.rachaActual === 1 ? '' : 's'} seguido
          {user?.rachaActual === 1 ? '' : 's'}
        </p>
      )}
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
