import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import { DEFAULT_THEME, usePortal } from '../../context/AuthContext';

export const THEME_PRESETS = [
  {
    name: 'Default Teal',
    primaryColor: '#0f766e',
    secondaryColor: '#10b981',
    sidebarColor: '#064e3b',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#0f766e',
    buttonTextColor: '#ffffff',
    textAccent: '#0f766e',
    borderColor: '#e2e8f0',
    borderRadius: '10px',
  },
  {
    name: 'Emerald Forest',
    primaryColor: '#047857',
    secondaryColor: '#34d399',
    sidebarColor: '#022c22',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#047857',
    buttonTextColor: '#ffffff',
    textAccent: '#047857',
    borderColor: '#d1fae5',
    borderRadius: '12px',
  },
  {
    name: 'Ocean Breeze',
    primaryColor: '#0284c7',
    secondaryColor: '#38bdf8',
    sidebarColor: '#0c4a6e',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#0284c7',
    buttonTextColor: '#ffffff',
    textAccent: '#0284c7',
    borderColor: '#e0f2fe',
    borderRadius: '10px',
  },
  {
    name: 'Royal Violet',
    primaryColor: '#7c3aed',
    secondaryColor: '#a78bfa',
    sidebarColor: '#3b0764',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#7c3aed',
    buttonTextColor: '#ffffff',
    textAccent: '#7c3aed',
    borderColor: '#ede9fe',
    borderRadius: '12px',
  },
  {
    name: 'Amber Sunset',
    primaryColor: '#d97706',
    secondaryColor: '#fbbf24',
    sidebarColor: '#451a03',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#d97706',
    buttonTextColor: '#ffffff',
    textAccent: '#d97706',
    borderColor: '#fef3c7',
    borderRadius: '8px',
  },
  {
    name: 'Rose Garden',
    primaryColor: '#e11d48',
    secondaryColor: '#fb7185',
    sidebarColor: '#4c0519',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#e11d48',
    buttonTextColor: '#ffffff',
    textAccent: '#e11d48',
    borderColor: '#ffe4e6',
    borderRadius: '14px',
  },
  {
    name: 'Crimson Tide',
    primaryColor: '#b91c1c',
    secondaryColor: '#f87171',
    sidebarColor: '#450a0a',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#b91c1c',
    buttonTextColor: '#ffffff',
    textAccent: '#b91c1c',
    borderColor: '#fee2e2',
    borderRadius: '8px',
  },
  {
    name: 'Midnight Teal',
    primaryColor: '#0e7490',
    secondaryColor: '#22d3ee',
    sidebarColor: '#082f49',
    sidebarTextColor: '#ffffff',
    headerColor: '#ffffff',
    cardColor: '#ffffff',
    buttonColor: '#0e7490',
    buttonTextColor: '#ffffff',
    textAccent: '#0e7490',
    borderColor: '#cffafe',
    borderRadius: '16px',
  },
];

const RADIUS_OPTIONS = [
  { label: 'Sharp', value: '0px' },
  { label: 'Subtle', value: '6px' },
  { label: 'Standard', value: '10px' },
  { label: 'Rounded', value: '16px' },
  { label: 'Pill / Extra', value: '24px' },
];

export default function ThemeSettingsPage() {
  const { theme, setTheme } = usePortal();
  const [form, setForm] = useState(() => ({
    presetName: theme?.presetName || 'Default Teal',
    primaryColor: theme?.primaryColor || '#0f766e',
    secondaryColor: theme?.secondaryColor || '#10b981',
    sidebarColor: theme?.sidebarColor || '#064e3b',
    sidebarTextColor: theme?.sidebarTextColor || '#ffffff',
    headerColor: theme?.headerColor || '#ffffff',
    cardColor: theme?.cardColor || '#ffffff',
    buttonColor: theme?.buttonColor || '#0f766e',
    buttonTextColor: theme?.buttonTextColor || '#ffffff',
    textAccent: theme?.textAccent || '#0f766e',
    borderColor: theme?.borderColor || '#e2e8f0',
    borderRadius: theme?.borderRadius || '10px',
  }));

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function applyPreset(preset) {
    const updated = {
      ...form,
      presetName: preset.name,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      sidebarColor: preset.sidebarColor,
      sidebarTextColor: preset.sidebarTextColor,
      headerColor: preset.headerColor,
      cardColor: preset.cardColor,
      buttonColor: preset.buttonColor,
      buttonTextColor: preset.buttonTextColor,
      textAccent: preset.textAccent,
      borderColor: preset.borderColor,
      borderRadius: preset.borderRadius,
    };
    setForm(updated);
    setTheme(updated);
    setNotice(`Applied "${preset.name}" preset preview.`);
  }

  function handleColorChange(key, value) {
    const updated = { ...form, [key]: value, presetName: 'Custom' };
    setForm(updated);
    setTheme(updated);
  }

  function handleRadiusChange(val) {
    const updated = { ...form, borderRadius: val };
    setForm(updated);
    setTheme(updated);
  }

  async function handleSave() {
    try {
      setSaving(true);
      setError('');
      setNotice('');
      const { data } = await api.put('/settings/theme', { theme: form });
      setTheme(data.theme);
      setNotice('Theme settings saved and applied across the portal!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save theme settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!window.confirm('Reset all portal theme settings back to the default teal theme?')) return;
    try {
      setSaving(true);
      setError('');
      setNotice('');
      const { data } = await api.put('/settings/theme', { theme: DEFAULT_THEME });
      setForm(data.theme);
      setTheme(data.theme);
      setNotice('Theme reset back to default.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset theme settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalLayout pageTitle="Theme Settings">
      <div className="max-w-4xl space-y-8">
        {/* Header Intro */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Palette className="h-6 w-6 text-teal-700" />
              <span>Portal Theme Configurator</span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Customize portal color palettes, navigation bar colors, and component border radius.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-slate-500" />
              <span>Reset Default</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Theme'}</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              {notice}
            </span>
            <button type="button" onClick={() => setNotice('')} className="text-emerald-700 hover:text-emerald-900">
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* 1. Theme Presets Grid */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>Selectable Theme Presets</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any preset to apply curated color swatches across your portal
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              Active: {form.presetName}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {THEME_PRESETS.map((preset) => {
              const isSelected = form.presetName === preset.name;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-teal-600 ring-2 ring-teal-500/30 bg-teal-50/20 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-xs bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 truncate">{preset.name}</span>
                    {isSelected && (
                      <span className="h-4 w-4 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>

                  {/* Multi-Color Palette Swatch */}
                  <div className="flex items-center gap-1.5 h-6 w-full rounded-lg overflow-hidden border border-slate-200 p-0.5 bg-slate-50">
                    <div
                      className="h-full flex-1 rounded-xs"
                      style={{ backgroundColor: preset.sidebarColor }}
                      title={`Sidebar: ${preset.sidebarColor}`}
                    />
                    <div
                      className="h-full flex-1 rounded-xs"
                      style={{ backgroundColor: preset.primaryColor }}
                      title={`Primary: ${preset.primaryColor}`}
                    />
                    <div
                      className="h-full flex-1 rounded-xs"
                      style={{ backgroundColor: preset.secondaryColor }}
                      title={`Accent: ${preset.secondaryColor}`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Custom Colors & Panel Colors */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Custom Colors & Panel Configuration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Fine-tune individual branding colors using color pickers or hex codes
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: 'primaryColor', label: 'Primary Brand Color', desc: 'Main buttons, key badges' },
              { key: 'secondaryColor', label: 'Secondary / Accent', desc: 'Highlights & active accents' },
              { key: 'sidebarColor', label: 'Sidebar Panel Color', desc: 'Left navigation background' },
              { key: 'sidebarTextColor', label: 'Sidebar Text Color', desc: 'Text inside the left sidebar' },
              { key: 'buttonColor', label: 'Primary Button Color', desc: 'Action buttons' },
              { key: 'textAccent', label: 'Text Accent Color', desc: 'Highlighted links & headers' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="block text-xs font-bold text-slate-800 mb-0.5">{label}</label>
                <p className="text-[11px] text-slate-500 mb-2">{desc}</p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form[key]}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="h-8 w-10 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={form[key]}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs uppercase bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Border Radius Selector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Border Styling (Border Radius)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select roundness for cards, modals, buttons, and inputs across the portal
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {RADIUS_OPTIONS.map((opt) => {
              const active = form.borderRadius === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleRadiusChange(opt.value)}
                  className={`p-3.5 border text-center transition-all cursor-pointer flex flex-col items-center gap-2 ${
                    active
                      ? 'border-teal-600 ring-2 ring-teal-500/30 bg-teal-50/30 font-bold text-teal-900'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                  style={{ borderRadius: opt.value }}
                >
                  <div
                    className="h-8 w-12 border-2 border-teal-600/60 bg-teal-100/40"
                    style={{ borderRadius: opt.value }}
                  />
                  <div className="text-xs">
                    <p className="font-semibold">{opt.label}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">{opt.value}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Live Component Preview Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Live Component Preview</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulated components styled with your active configuration
            </p>
          </div>

          <div
            className="p-5 border bg-slate-50 flex flex-col md:flex-row items-center justify-between gap-4"
            style={{ borderRadius: form.borderRadius }}
          >
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-12 flex items-center justify-center text-white font-bold"
                style={{ backgroundColor: form.primaryColor, borderRadius: form.borderRadius }}
              >
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">SSF Puthoor Sector</h4>
                <p className="text-xs text-slate-500">Theme Preview Active: {form.presetName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: `${form.secondaryColor}25`,
                  color: form.primaryColor,
                  borderRadius: form.borderRadius,
                }}
              >
                Accent Tag
              </span>
              <button
                type="button"
                className="px-4 py-2 text-xs font-semibold text-white shadow-xs"
                style={{
                  backgroundColor: form.buttonColor,
                  color: form.buttonTextColor,
                  borderRadius: form.borderRadius,
                }}
              >
                Action Button
              </button>
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
