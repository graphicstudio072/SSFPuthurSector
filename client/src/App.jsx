import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import UnitDashboardPage from './pages/unit/UnitDashboardPage';
import SectorDashboardPage from './pages/sector/SectorDashboardPage';
import UnitManagementPage from './pages/sector/UnitManagementPage';
import CandidatesPage from './pages/sector/CandidatesPage';
import AttendanceMarkingPage from './pages/sector/AttendanceMarkingPage';
import ReportsPage from './pages/sector/ReportsPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'sector_admin' ? '/sector' : '/unit'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Unit Admin (Strictly View-Only) */}
          <Route
            path="/unit"
            element={
              <ProtectedRoute allowedRole="unit_admin">
                <UnitDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Sector Admin (Full Control) */}
          <Route
            path="/sector"
            element={
              <ProtectedRoute allowedRole="sector_admin">
                <SectorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sector/units"
            element={
              <ProtectedRoute allowedRole="sector_admin">
                <UnitManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sector/candidates"
            element={
              <ProtectedRoute allowedRole="sector_admin">
                <CandidatesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sector/attendance"
            element={
              <ProtectedRoute allowedRole="sector_admin">
                <AttendanceMarkingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sector/reports"
            element={
              <ProtectedRoute allowedRole="sector_admin">
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
