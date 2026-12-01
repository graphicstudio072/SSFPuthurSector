import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 rounded-full border-4 border-teal-200 border-t-teal-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600">Verifying portal session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const target =
      user.role === 'sector_admin'
        ? '/sector'
        : user.role === 'secretariat_member'
        ? '/secretariat'
        : '/unit';
    return <Navigate to={target} replace />;
  }

  return children;
}
