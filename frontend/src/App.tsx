import { Route, Routes } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage/AuthCallbackPage';
import { PendingUsersPage } from './pages/PendingUsersPage/PendingUsersPage';
import { DeclareShipsPage } from './pages/DeclareShipsPage/DeclareShipsPage';
import { PlayersPage } from './pages/PlayersPage/PlayersPage';
import { DonationsPage } from './pages/DonationsPage/DonationsPage';
import { DonationRulesPage } from './pages/DonationRulesPage/DonationRulesPage';
import { FinesPage } from './pages/FinesPage/FinesPage';
import { MyDonationsPage } from './pages/MyDonationsPage/MyDonationsPage';
import { EventsPage } from './pages/EventsPage/EventsPage';
import { EnemiesPage } from './pages/EnemiesPage/EnemiesPage';
import { HomePage } from './pages/HomePage/HomePage';
import { DashboardPage } from './pages/DashboardPage/DashboardPage';
import { ReturnsPage } from './pages/ReturnsPage/ReturnsPage';
import { PermissionsPage } from './pages/PermissionsPage/PermissionsPage';
import { RafflesPage } from './pages/RafflesPage/RafflesPage';
import { RaffleDetailPage } from './pages/RaffleDetailPage/RaffleDetailPage';
import { RaffleDrawPage } from './pages/RaffleDrawPage/RaffleDrawPage';
import { RequireAuth } from './components/RequireAuth/RequireAuth';
import { AppLayout } from './components/AppLayout/AppLayout';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route
        path="/inicio"
        element={
          <RequireAuth>
            <AppLayout>
              <HomePage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/admin/pendientes"
        element={
          <RequireAuth>
            <AppLayout>
              <PendingUsersPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/barcos"
        element={
          <RequireAuth>
            <AppLayout>
              <DeclareShipsPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/jugadores"
        element={
          <RequireAuth>
            <AppLayout>
              <PlayersPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/donaciones"
        element={
          <RequireAuth>
            <AppLayout>
              <DonationsPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/reglas-donacion"
        element={
          <RequireAuth>
            <AppLayout>
              <DonationRulesPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/multas"
        element={
          <RequireAuth>
            <AppLayout>
              <FinesPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/mis-donaciones"
        element={
          <RequireAuth>
            <AppLayout>
              <MyDonationsPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/eventos"
        element={
          <RequireAuth>
            <AppLayout>
              <EventsPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/enemigos"
        element={
          <RequireAuth>
            <AppLayout>
              <EnemiesPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/retornos"
        element={
          <RequireAuth>
            <AppLayout>
              <ReturnsPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/permisos"
        element={
          <RequireAuth>
            <AppLayout>
              <PermissionsPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/sorteos"
        element={
          <RequireAuth>
            <AppLayout>
              <RafflesPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/sorteos/:id"
        element={
          <RequireAuth>
            <AppLayout>
              <RaffleDetailPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/sorteos/:id/sortear"
        element={
          <RequireAuth>
            <AppLayout>
              <RaffleDrawPage />
            </AppLayout>
          </RequireAuth>
        }
      />
    </Routes>
  );
}

export default App;
