import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Bot, ImageIcon, Info, KeyRound, Lock, Palette, Save, Trash2, Upload, User, X,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import { useAuth, usePortal } from '../../context/AuthContext';

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PortalSettingsPage() {
  const { user, updateSession } = useAuth();
  const { logoUrl, setLogoUrl, posters, setPosters } = usePortal();

  // ── Change Credentials ──
  const [credForm, setCredForm] = useState({ currentPassword: '', newUsername: '', newPassword: '', confirmPassword: '' });
  const [credSaving, setCredSaving] = useState(false);
  const [credError, setCredError] = useState('');
  const [credNotice, setCredNotice] = useState('');

  // ── Logo ──
  const logoInputRef = useRef(null);
  const [logoPreview, setLogoPreview] = useState(logoUrl);
  const [logoSaving, setLogoSaving] = useState(false);
  const [logoError, setLogoError] = useState('');
  const [logoNotice, setLogoNotice] = useState('');

  // ── Posters ──
  const posterInputRef = useRef(null);
  const [posterSaving, setPosterSaving] = useState(false);
  const [posterError, setPosterError] = useState('');
  const [posterNotice, setPosterNotice] = useState('');
  const [newPosterTitle, setNewPosterTitle] = useState('');

  // ── Change Username (Dedicated) ──
  const [userForm, setUserForm] = useState({ newUsername: '', currentPassword: '' });
  const [userSaving, setUserSaving] = useState(false);
  const [userError, setUserError] = useState('');
  const [userNotice, setUserNotice] = useState('');

  // ── Bot Config (SSF PUTHUR & Custom Bot) ──
  const [botForm, setBotForm] = useState({
    botName: 'SSF PUTHUR',
    enabled: true,
    providerType: 'webhook',
    botToken: '',
    webhookUrl: '',
    defaultMessageTemplate:
      'Assalamu Alaikum {{fullName}}, your SSF PUTHUR Secretariat Member account ({{designation}}) is ready. Login Username: {{username}}',
  });
  const [botSaving, setBotSaving] = useState(false);
  const [botError, setBotError] = useState('');
  const [botNotice, setBotNotice] = useState('');

  useEffect(() => {
    setLogoPreview(logoUrl);
  }, [logoUrl]);

  useEffect(() => {
    api
      .get('/settings/bot')
      .then(({ data }) => {
        if (data.botConfig) setBotForm(data.botConfig);
      })
      .catch(() => {});
  }, []);

  async function handleUsernameSubmit(e) {
    e.preventDefault();
    setUserError('');
    setUserNotice('');
    const cleanNew = userForm.newUsername.trim().toLowerCase();
    if (!cleanNew || cleanNew.length < 3) {
      return setUserError('New username must be at least 3 characters.');
    }
    if (cleanNew === (user?.username || '').toLowerCase()) {
      return setUserError('New username must be different from your current username.');
    }
    if (!userForm.currentPassword) {
      return setUserError('Current password is required to verify username change.');
    }
    try {
      setUserSaving(true);
      const { data } = await api.put('/auth/credentials', {
        currentPassword: userForm.currentPassword,
        newUsername: cleanNew,
      });
      updateSession(data.token, data.user);
      setUserNotice(`Portal username changed to "${data.user.username}".`);
      setUserForm({ newUsername: '', currentPassword: '' });
    } catch (err) {
      setUserError(err.response?.data?.message || 'Failed to update portal username.');
    } finally {
      setUserSaving(false);
    }
  }

  async function handleBotSave(e) {
    e.preventDefault();
    setBotError('');
    setBotNotice('');
    try {
      setBotSaving(true);
      const { data } = await api.put('/settings/bot', { botConfig: botForm });
      setBotForm(data.botConfig);
      setBotNotice(data.message || 'Bot configuration saved.');
    } catch (err) {
      setBotError(err.response?.data?.message || 'Failed to save bot configuration.');
    } finally {
      setBotSaving(false);
    }
  }

  // ── Credentials Submit ──
  async function handleCredSubmit(e) {
    e.preventDefault();
    setCredError('');
    setCredNotice('');

    const { currentPassword, newUsername, newPassword, confirmPassword } = credForm;
    if (!currentPassword) return setCredError('Current password is required.');
    if (!newUsername && !newPassword) return setCredError('Enter a new username or new password to update.');
    if (newPassword && newPassword !== confirmPassword) return setCredError('New passwords do not match.');

    try {
      setCredSaving(true);
      const { data } = await api.put('/auth/credentials', {
        currentPassword,
        newUsername: newUsername.trim() || undefined,
        newPassword: newPassword || undefined,
      });
      updateSession(data.token, data.user);
      setCredNotice(data.message);
      setCredForm({ currentPassword: '', newUsername: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setCredError(err.response?.data?.message || 'Failed to update credentials.');
    } finally {
      setCredSaving(false);
    }
  }

  // ── Logo Upload ──
  async function handleLogoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setLogoError('Please select a valid image file.');
    if (file.size > 3 * 1024 * 1024) return setLogoError('Logo image must be under 3 MB.');
    try {
      const dataUrl = await readFileAsDataURL(file);
      setLogoPreview(dataUrl);
      setLogoError('');
    } catch {
      setLogoError('Failed to read the selected image.');
    }
  }

  async function handleLogoSave() {
    setLogoError('');
    setLogoNotice('');
    try {
      setLogoSaving(true);
      const { data } = await api.put('/settings/logo', { logoUrl: logoPreview || '' });
      setLogoUrl(data.logoUrl);
      setLogoPreview(data.logoUrl);
      setLogoNotice(data.message);
    } catch (err) {
      setLogoError(err.response?.data?.message || 'Failed to save logo.');
    } finally {
      setLogoSaving(false);
    }
  }

  async function handleLogoClear() {
    setLogoPreview('');
    setLogoError('');
    setLogoNotice('');
  }

  // ── Poster Upload ──
  async function handlePosterUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const invalid = files.find((f) => !f.type.startsWith('image/') || f.size > 3 * 1024 * 1024);
    if (invalid) return setPosterError('Each poster must be a valid image under 3 MB.');

    try {
      setPosterSaving(true);
      setPosterError('');
      setPosterNotice('');

      const postersToUpload = await Promise.all(
        files.map(async (f) => ({ title: newPosterTitle.trim(), imageUrl: await readFileAsDataURL(f) }))
      );

      const { data } = await api.post('/settings/posters', { posters: postersToUpload });
      setPosters(data.posters);
      setNewPosterTitle('');
      setPosterNotice(`${files.length} poster(s) uploaded successfully.`);
      e.target.value = '';
    } catch (err) {
      setPosterError(err.response?.data?.message || 'Failed to upload poster(s).');
    } finally {
      setPosterSaving(false);
    }
  }

  async function handlePosterDelete(posterId) {
    if (!window.confirm('Remove this poster?')) return;
    try {
      const { data } = await api.delete(`/settings/posters/${posterId}`);
      setPosters(data.posters);
      setPosterNotice('Poster removed.');
    } catch (err) {
      setPosterError(err.response?.data?.message || 'Failed to remove poster.');
    }
  }

  return (
    <PortalLayout pageTitle="Portal Settings">
      <div className="max-w-2xl space-y-8">

        {/* ── Theme Settings Quick Link ── */}
        <Link
          to="/sector/settings/theme"
          className="bg-gradient-to-r from-teal-800 to-emerald-800 rounded-2xl p-5 text-white flex items-center justify-between shadow-md hover:shadow-lg transition-all group"
        >
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Palette className="h-5 w-5 text-emerald-200" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white group-hover:text-emerald-100 transition-colors">
                Portal Theme Configurator
              </h3>
              <p className="text-xs text-emerald-100/80 mt-0.5">
                Customize brand colors, theme presets &amp; border radiuses across all portals
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 text-emerald-200 group-hover:translate-x-1 transition-transform shrink-0" />
        </Link>

        {/* ── Change Portal Username ── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Change Portal Username</h2>
              <p className="text-xs text-slate-500">
                Current username: <strong className="font-mono text-slate-700">{user?.username}</strong>
              </p>
            </div>
          </div>

          {userNotice && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
              <span>{userNotice}</span>
              <button type="button" onClick={() => setUserNotice('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          {userError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
              {userError}
            </div>
          )}

          <form onSubmit={handleUsernameSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  New Portal Username *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.newUsername}
                  onChange={(e) => setUserForm({ ...userForm, newUsername: e.target.value })}
                  placeholder="Enter new username (min 3 chars)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={userForm.currentPassword}
                  onChange={(e) => setUserForm({ ...userForm, currentPassword: e.target.value })}
                  placeholder="Verify current password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={userSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{userSaving ? 'Updating...' : 'Update Portal Username'}</span>
            </button>
          </form>
        </div>

        {/* ── Change Credentials ── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Change Portal Credentials</h2>
              <p className="text-xs text-slate-500">Update your Sector Admin username or password</p>
            </div>
          </div>

          {credNotice && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
              <span>{credNotice}</span>
              <button type="button" onClick={() => setCredNotice('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          {credError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
              {credError}
            </div>
          )}

          <form onSubmit={handleCredSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Current Password *
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required
                  value={credForm.currentPassword}
                  onChange={(e) => setCredForm({ ...credForm, currentPassword: e.target.value })}
                  placeholder="Current password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                New Username <span className="text-slate-400 font-normal">(leave blank to keep current)</span>
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={credForm.newUsername}
                  onChange={(e) => setCredForm({ ...credForm, newUsername: e.target.value })}
                  placeholder={`Current: ${user?.username || ''}`}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                New Password <span className="text-slate-400 font-normal">(leave blank to keep current)</span>
              </label>
              <input
                type="password"
                value={credForm.newPassword}
                onChange={(e) => setCredForm({ ...credForm, newPassword: e.target.value })}
                placeholder="New password (min. 4 characters)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={credForm.confirmPassword}
                onChange={(e) => setCredForm({ ...credForm, confirmPassword: e.target.value })}
                placeholder="Repeat new password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <button
              type="submit"
              disabled={credSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{credSaving ? 'Saving...' : 'Update Credentials'}</span>
            </button>
          </form>
        </div>

        {/* ── Bot Configuration (SSF PUTHUR & Custom Bot) ── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Bot Notification Settings (SSF PUTHUR)</h2>
                <p className="text-xs text-slate-500">
                  Configure the SSF PUTHUR bot or plug in your own custom Bot Token / Webhook URL
                </p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={botForm.enabled}
                onChange={(e) => setBotForm({ ...botForm, enabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
              />
              Enabled
            </label>
          </div>

          {botNotice && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
              <span>{botNotice}</span>
              <button type="button" onClick={() => setBotNotice('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          {botError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
              {botError}
            </div>
          )}

          <form onSubmit={handleBotSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Bot Name
                </label>
                <input
                  type="text"
                  value={botForm.botName}
                  onChange={(e) => setBotForm({ ...botForm, botName: e.target.value })}
                  placeholder="SSF PUTHUR"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Bot Provider Type
                </label>
                <select
                  value={botForm.providerType}
                  onChange={(e) => setBotForm({ ...botForm, providerType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="webhook">Custom Webhook URL</option>
                  <option value="whatsapp_cloud">WhatsApp Cloud / Gateway API</option>
                  <option value="telegram">Telegram Bot API</option>
                  <option value="custom_api">Custom REST API</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Custom Webhook / API Endpoint URL
              </label>
              <input
                type="url"
                value={botForm.webhookUrl}
                onChange={(e) => setBotForm({ ...botForm, webhookUrl: e.target.value })}
                placeholder="https://your-bot-endpoint.example.com/send"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Bot Token / API Key
              </label>
              <input
                type="password"
                value={botForm.botToken}
                onChange={(e) => setBotForm({ ...botForm, botToken: e.target.value })}
                placeholder="Enter your custom bot token or bearer key"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Default Message Template
              </label>
              <textarea
                rows={3}
                value={botForm.defaultMessageTemplate}
                onChange={(e) =>
                  setBotForm({ ...botForm, defaultMessageTemplate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Supported variables: <code>{'{{fullName}}'}</code>, <code>{'{{designation}}'}</code>,{' '}
                <code>{'{{username}}'}</code>
              </p>
            </div>

            <button
              type="submit"
              disabled={botSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{botSaving ? 'Saving...' : 'Save Bot Configuration'}</span>
            </button>
          </form>
        </div>

        {/* ── Site Logo ── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Site Logo</h2>
              <p className="text-xs text-slate-500">Displayed in the sidebar across the portal</p>
            </div>
          </div>

          {logoNotice && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
              <span>{logoNotice}</span>
              <button type="button" onClick={() => setLogoNotice('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          {logoError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
              {logoError}
            </div>
          )}

          <div className="flex items-center gap-4 flex-wrap">
            <div className="h-20 w-20 rounded-2xl border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden bg-slate-50">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo preview" className="h-full w-full object-contain" />
              ) : (
                <ImageIcon className="h-8 w-8 text-slate-300" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoSelect} />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Choose Logo Image
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleLogoSave}
                  disabled={logoSaving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {logoSaving ? 'Saving...' : 'Save Logo'}
                </button>
                {logoPreview && (
                  <button
                    type="button"
                    onClick={handleLogoClear}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Poster Banners ── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Poster Banners</h2>
              <p className="text-xs text-slate-500">Displayed as a banner slider on the dashboards</p>
            </div>
          </div>

          {/* Banner Upload Dimensions Guidance (Pixels) */}
          <div className="mb-4 rounded-xl bg-teal-50/70 border border-teal-200/80 p-3 text-xs text-teal-900 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-teal-950">Recommended Banner Dimensions:</p>
              <p className="text-teal-800 mt-0.5 leading-relaxed">
                Exact size: <strong className="text-teal-950">1200 × 400 px</strong> (or 3:1 landscape aspect ratio, min 800 × 300 px). Supported formats: JPG, PNG, WebP (max 3 MB per file).
              </p>
            </div>
          </div>

          {posterNotice && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
              <span>{posterNotice}</span>
              <button type="button" onClick={() => setPosterNotice('')}><X className="h-4 w-4" /></button>
            </div>
          )}
          {posterError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
              {posterError}
            </div>
          )}

          <div className="flex flex-wrap items-end gap-3 mb-5">
            <div className="flex-1 min-w-48">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Poster Title (optional)</label>
              <input
                type="text"
                value={newPosterTitle}
                onChange={(e) => setNewPosterTitle(e.target.value)}
                placeholder="e.g. Sector Executive Meet 2026"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <input ref={posterInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePosterUpload} />
              <button
                type="button"
                onClick={() => posterInputRef.current?.click()}
                disabled={posterSaving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                {posterSaving ? 'Uploading...' : 'Upload Poster(s)'}
              </button>
            </div>
          </div>

          {/* Existing Posters Grid */}
          {posters.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl">
              No posters uploaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {posters.map((poster) => (
                <div key={poster._id} className="relative rounded-xl overflow-hidden border border-slate-200 group">
                  <img
                    src={poster.imageUrl}
                    alt={poster.title || 'Poster'}
                    className="w-full h-36 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => handlePosterDelete(poster._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  {poster.title && (
                    <div className="px-3 py-2 bg-white border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-700 truncate">{poster.title}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </PortalLayout>
  );
}
