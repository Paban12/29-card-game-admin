import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useStore } from 'react-redux';
import { selectIsAuthenticated } from './features/adminAuth/adminAuthSlice';
import { connectAdminSocket, disconnectAdminSocket } from './socket/adminSocketClient';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users, { UserDetailPage } from './pages/Users';
import Rooms, { RoomDetailPage } from './pages/Rooms';
import Games, { GameDetail } from './pages/Games';
import Reports from './pages/Reports';
import Robots from './pages/Robots';
import Roles from './pages/Roles';
import Settings from './pages/Settings';
import { AuditHistory, CoinHistory, GameHistory, PurchaseHistory, RobotHistory } from './pages/History';
import PlayerLookup from './pages/PlayerLookup';
import Broadcast from './pages/Broadcast';
import DataExport from './pages/DataExport';
import Achievements from './pages/Achievements';
import StoreCatalog from './pages/StoreCatalog';
import Staff from './pages/Staff';

const guard = (permission, el) => <ProtectedRoute permission={permission}>{el}</ProtectedRoute>;

export default function App() {
  const store = useStore();
  const authed = useSelector(selectIsAuthenticated);
  const token = useSelector((s) => s.adminAuth.accessToken);

  useEffect(() => {
    if (authed && token) connectAdminSocket(store, token);
    else disconnectAdminSocket();
    return undefined;
  }, [authed, token, store]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={guard('dashboard.view', <Dashboard />)} />
        <Route path="users" element={guard('users.view', <Users />)} />
        <Route path="users/:id" element={guard('users.view', <UserDetailPage />)} />
        <Route path="rooms" element={guard('rooms.view', <Rooms />)} />
        <Route path="rooms/:id" element={guard('rooms.view', <RoomDetailPage />)} />
        <Route path="games" element={guard('games.view', <Games />)} />
        <Route path="games/:id" element={guard('games.view', <GameDetail />)} />
        <Route path="reports" element={guard('reports.view', <Reports />)} />
        <Route path="robots" element={guard('robots.manage', <Robots />)} />
        <Route path="staff" element={guard('staff.view', <Staff />)} />
        <Route path="roles" element={guard('roles.manage', <Roles />)} />
        <Route path="settings" element={guard('settings.view', <Settings />)} />
        <Route path="achievements" element={guard('settings.edit', <Achievements />)} />
        <Route path="store" element={guard('settings.edit', <StoreCatalog />)} />
        <Route path="players" element={guard('users.view', <PlayerLookup />)} />
        <Route path="game-history" element={guard('games.view', <GameHistory />)} />
        <Route path="coin-history" element={guard('users.view', <CoinHistory />)} />
        <Route path="purchases" element={guard('users.view', <PurchaseHistory />)} />
        <Route path="robot-history" element={guard('games.view', <RobotHistory />)} />
        <Route path="broadcast" element={guard('broadcast.view', <Broadcast />)} />
        <Route path="export" element={guard('reports.export', <DataExport />)} />
        <Route path="audit-logs" element={guard('audit.view', <AuditHistory />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
