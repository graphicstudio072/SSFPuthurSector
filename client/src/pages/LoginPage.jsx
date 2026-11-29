import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  User,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    key: 'sector',
    label: 'Sector Admin (Full Control)',
    badge: 'sector_admin',
    username: 'sectoradmin',
    password: 'Sector@123',
    description: 'Manage units, unit credentials, candidates, attendance & reports.',
  },
  {
    key: 'unit',
    label: 'Unit A Admin (View-Only)',
    badge: 'unit_admin',
    username: 'unita_admin',
    password: 'UnitA@123',
    description: 'Read-only attendance dashboard & CSV/print exports for Unit A.',
  },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'sector_admin' ? '/sector' : '/unit', { replace: true });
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
      navigate(loggedUser.role === 'sector_admin' ? '/sector' : '/unit', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to sign in. Please verify your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function applyDemo(account) {
    setUsername(account.username);
    setPassword(account.password);
    setError('');
  }

  async function copyCredentials(account) {
    try {
      await navigator.clipboard.writeText(`${account.username} / ${account.password}`);
      setCopiedKey(account.key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      applyDemo(account);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Branding & Demo Panel */}
        <div className="lg:col-span-6 bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-800 text-white rounded-2xl p-7 sm:p-9 shadow-xl flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span>Official Organizational Portal</span>
            </div>

            <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight text-white">
              SSF Puthoor Sector
            </h1>
            <p className="mt-3 text-sm sm:text-base text-teal-100/90 leading-relaxed">
              Unified sector &amp; unit management portal for candidate registration, event
              attendance tracking, and real-time organizational reporting.
            </p>
          </div>

          {/* Clickable / Copyable Demo Credentials */}
          <div className="mt-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200 mb-3">
              <Sparkles className="h-4 w-4" />
              <span>Demo Credentials (Click to Autofill)</span>
            </div>

            <div className="space-y-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.key}
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-4 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => applyDemo(acc)}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{acc.label}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-100 border border-emerald-300/20">
                          {acc.badge}
                        </span>
                      </div>
                      <p className="text-xs text-teal-100/80 mt-1">{acc.description}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-mono text-emerald-100">
                        <span>
                          User: <strong className="text-white">{acc.username}</strong>
                        </span>
                        <span>
                          Pass: <strong className="text-white">{acc.password}</strong>
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => applyDemo(acc)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-teal-950 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        onClick={() => copyCredentials(acc)}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
                        title="Copy username & password"
                      >
                        {copiedKey === acc.key ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-300" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-3 text-[11px] text-teal-200/80">
              Additional seeded Unit Admins: <code className="text-white">unitb_admin / UnitB@123</code>,{' '}
              <code className="text-white">unitc_admin / UnitC@123</code>
            </p>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-7 sm:p-10 shadow-xl border border-slate-200/80 flex flex-col justify-center">
          <div className="mb-7">
            <div className="h-12 w-12 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 mb-4">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Portal Sign In</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your Sector Admin or Unit Admin credentials to continue.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. sectoradmin or unita_admin"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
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
                  onClick={() => setShowPassword((prev) => !prev)}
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
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'Signing in...' : 'Sign In to Portal'}</span>
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Role-Based Access Control (RBAC)</span>
            <span className="font-medium text-teal-700">SSF Puthoor Sector</span>
          </div>
        </div>
      </div>
    </div>
  );
}
