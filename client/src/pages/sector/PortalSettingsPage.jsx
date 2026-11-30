import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ImageIcon, Info, KeyRound, Lock, Palette, Save, Trash2, Upload, User, X,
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

  useEffect(() => {
    setLogoPreview(logoUrl);
  }, [logoUrl]);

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
