import { Route, Routes } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage/AuthCallbackPage';
import { PendingUsersPage } from './pages/PendingUsersPage/PendingUsersPage';
import { DeclareShipsPage } from './pages/DeclareShipsPage/DeclareShipsPage';
import { PlayersPage } from './pages/PlayersPage/PlayersPage';
import { RequireAuth } from './components/RequireAuth/RequireAuth';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route
        path="/admin/pendientes"
        element={
          <RequireAuth>
            <PendingUsersPage />
          </RequireAuth>
        }
      />
      <Route
        path="/barcos"
        element={
          <RequireAuth>
            <DeclareShipsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/jugadores"
        element={
          <RequireAuth>
            <PlayersPage />
          </RequireAuth>
        }
      />
    </Routes>
  );
}

export default App;
