import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { useAuth, usePortal } from '../context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { logoUrl } = usePortal();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function getRoleRoute(role) {
    if (role === 'sector_admin') return '/sector';
    if (role === 'secretariat_member') return '/secretariat';
    return '/unit';
  }

  useEffect(() => {
    if (user) {
      navigate(getRoleRoute(user.role), { replace: true });
    }
  }, [user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }
    try {
      setSubmitting(true);
      const loggedUser = await login(username.trim(), password);
      navigate(getRoleRoute(loggedUser.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-emerald-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Brand Icon / Custom Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-white border border-slate-200/80 shadow-md flex items-center justify-center mb-3 overflow-hidden p-1.5">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="SSF Puthoor Sector Logo"
                className="h-full w-full object-contain rounded-xl"
              />
            ) : (
              <div className="h-full w-full rounded-xl bg-teal-700 flex items-center justify-center">
                <ShieldCheck className="h-8 w-8 text-white" />
              </div>
            )}
          </div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">SSF Puthoor Sector</h2>
          <p className="text-xs text-slate-500 mt-0.5">Organizational Portal</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Portal Sign In</h1>
          <p className="text-sm text-slate-500 mb-6">Enter your sector admin credentials to continue.</p>

          {error && (
            <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer mt-2"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'Signing in...' : 'Sign In Portal'}</span>
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-400 mt-5">
          Role-based access control · SSF Puthoor Sector
        </p>
      </div>
    </div>
  );
}
