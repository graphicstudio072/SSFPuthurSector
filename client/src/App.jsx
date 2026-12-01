import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import UnitDashboardPage from './pages/unit/UnitDashboardPage';
import SectorDashboardPage from './pages/sector/SectorDashboardPage';
import UnitManagementPage from './pages/sector/UnitManagementPage';
import CandidatesPage from './pages/sector/CandidatesPage';
import EventsPage from './pages/sector/EventsPage';
import AttendanceMarkingPage from './pages/sector/AttendanceMarkingPage';
import ReportsPage from './pages/sector/ReportsPage';
import PortalSettingsPage from './pages/sector/PortalSettingsPage';
import ThemeSettingsPage from './pages/sector/ThemeSettingsPage';
import SecretariatMembersPage from './pages/sector/SecretariatMembersPage';
import SecretariatAttendancePage from './pages/sector/SecretariatAttendancePage';
import SecretariatDashboardPage from './pages/secretariat/SecretariatDashboardPage';
import ThemeApplicator from './components/ThemeApplicator';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'sector_admin') return <Navigate to="/sector" replace />;
  if (user.role === 'secretariat_member') return <Navigate to="/secretariat" replace />;
  return <Navigate to="/unit" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeApplicator />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Unit Admin (Read-Only) */}
          <Route
            path="/unit"
            element={
              <ProtectedRoute allowedRole="unit_admin">
                <UnitDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Secretariat Member Dashboard */}
          <Route
            path="/secretariat"
            element={
              <ProtectedRoute allowedRole="secretariat_member">
                <SecretariatDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Sector Admin (Full Control) */}
          <Route
            path="/sector"
            element={<ProtectedRoute allowedRole="sector_admin"><SectorDashboardPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/units"
            element={<ProtectedRoute allowedRole="sector_admin"><UnitManagementPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/candidates"
            element={<ProtectedRoute allowedRole="sector_admin"><CandidatesPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/events"
            element={<ProtectedRoute allowedRole="sector_admin"><EventsPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/attendance"
            element={<ProtectedRoute allowedRole="sector_admin"><AttendanceMarkingPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/reports"
            element={<ProtectedRoute allowedRole="sector_admin"><ReportsPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/settings"
            element={<ProtectedRoute allowedRole="sector_admin"><PortalSettingsPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/settings/theme"
            element={<ProtectedRoute allowedRole="sector_admin"><ThemeSettingsPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/secretariat"
            element={<ProtectedRoute allowedRole="sector_admin"><SecretariatMembersPage /></ProtectedRoute>}
          />
          <Route
            path="/sector/secretariat-attendance"
            element={<ProtectedRoute allowedRole="sector_admin"><SecretariatAttendancePage /></ProtectedRoute>}
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
