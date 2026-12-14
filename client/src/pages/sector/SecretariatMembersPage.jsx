import { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  KeyRound,
  Lock,
  Pencil,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

const SECRETARIAT_DESIGNATIONS = [
  'President',
  'General Secretary',
  'Finance Secretary',
  'Executive Secretary',
  'GD Secretary',
  'QD Secretary',
  'Wefri Secretary',
  "Let's Smile Secretary",
  'Public Relations Secretary',
  'Smart Core Secretary',
  'Secretariat Member',
];

const INITIAL_CREATE_FORM = {
  fullName: '',
  designation: 'Secretariat Member',
  phone: '',
  username: '',
  password: '',
  sendBotNotification: true,
  customMessage:
    'Assalamu Alaikum {{fullName}}, your SSF PUTHUR Secretariat Member account ({{designation}}) is ready. Login Username: {{username}}',
};

export default function SecretariatMembersPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  // Add Member Form / Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Edit Profile Modal
  const [editMember, setEditMember] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', designation: '', phone: '' });
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState('');

  // Separate Credentials Update Modal
  const [credMember, setCredMember] = useState(null);
  const [credForm, setCredForm] = useState({ username: '', password: '' });
  const [savingCreds, setSavingCreds] = useState(false);
  const [credError, setCredError] = useState('');

  // Bot Message Modal (SSF PUTHUR Bot)
  const [botMember, setBotMember] = useState(null);
  const [botMessage, setBotMessage] = useState('');
  const [botName, setBotName] = useState('SSF PUTHUR');
  const [sendingBot, setSendingBot] = useState(false);
  const [botError, setBotError] = useState('');

  async function loadMembers() {
    try {
      setLoading(true);
      const { data } = await api.get('/sector/secretariat-members');
      setMembers(data.members || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load secretariat members.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
    api
      .get('/settings/bot')
      .then(({ data }) => {
        if (data.botConfig?.botName) setBotName(data.botConfig.botName);
        if (data.botConfig?.defaultMessageTemplate) {
          INITIAL_CREATE_FORM.customMessage = data.botConfig.defaultMessageTemplate;
        }
      })
      .catch(() => {});
  }, []);

  async function handleCreateSubmit(e) {
    e.preventDefault();
    setCreateError('');
    if (
      !createForm.fullName.trim() ||
      !createForm.designation.trim() ||
      !createForm.phone.trim() ||
      !createForm.username.trim() ||
      !createForm.password
    ) {
      setCreateError('Please fill in all fields including login username and password.');
      return;
    }

    try {
      setCreating(true);
      const { data } = await api.post('/sector/secretariat-members', {
        fullName: createForm.fullName.trim(),
        designation: createForm.designation.trim(),
        phone: createForm.phone.trim(),
        username: createForm.username.trim(),
        password: createForm.password,
        sendBotNotification: createForm.sendBotNotification,
        customMessage: createForm.customMessage,
      });
      const botNote = data.botResult?.sent
        ? ` Bot "${data.botResult.botName}" notified ${createForm.phone.trim()}.`
        : '';
      setNotice(
        `Created Secretariat Member "${createForm.fullName.trim()}" and provisioned their Secretariat Member Dashboard.${botNote}`
      );
      setCreateForm(INITIAL_CREATE_FORM);
      setCreateOpen(false);
      await loadMembers();
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Unable to create secretariat member.');
    } finally {
      setCreating(false);
    }
  }

  function openBotModal(member) {
    setBotMember(member);
    setBotError('');
    setBotMessage(
      `Assalamu Alaikum ${member.fullName}, this is a message from ${botName} portal regarding your ${member.designation} role.`
    );
  }

  async function handleSendBotMessage(e) {
    e.preventDefault();
    setBotError('');
    if (!botMessage.trim()) {
      return setBotError('Please enter a message to send.');
    }
    try {
      setSendingBot(true);
      const { data } = await api.post(`/sector/secretariat-members/${botMember._id}/notify`, {
        message: botMessage.trim(),
      });
      setNotice(data.message || `Message sent via ${botName} bot.`);
      setBotMember(null);
    } catch (err) {
      setBotError(err.response?.data?.message || 'Failed to send bot message.');
    } finally {
      setSendingBot(false);
    }
  }

  function openEditModal(member) {
    setEditMember(member);
    setEditForm({
      fullName: member.fullName,
      designation: member.designation,
      phone: member.phone,
    });
    setEditError('');
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    setEditError('');
    if (!editForm.fullName.trim() || !editForm.designation.trim() || !editForm.phone.trim()) {
      setEditError('Full name, designation, and phone number are required.');
      return;
    }
    try {
      setEditing(true);
      await api.put(`/sector/secretariat-members/${editMember._id}`, {
        fullName: editForm.fullName.trim(),
        designation: editForm.designation.trim(),
        phone: editForm.phone.trim(),
      });
      setNotice(`Updated profile for "${editForm.fullName.trim()}".`);
      setEditMember(null);
      await loadMembers();
    } catch (err) {
      setEditError(err.response?.data?.message || 'Unable to update member profile.');
    } finally {
      setEditing(false);
    }
  }

  function openCredModal(member) {
    setCredMember(member);
    setCredForm({ username: member.username || '', password: '' });
    setCredError('');
  }

  async function handleCredSubmit(e) {
    e.preventDefault();
    setCredError('');
    const trimmedUser = credForm.username.trim().toLowerCase();
    const hasUserChange = trimmedUser && trimmedUser !== (credMember.username || '').toLowerCase();
    const hasPassChange = Boolean(credForm.password);

    if (!hasUserChange && !hasPassChange) {
      setCredError('Enter a new username or a new password to update credentials.');
      return;
    }

    try {
      setSavingCreds(true);
      await api.put(`/sector/secretariat-members/${credMember._id}/credentials`, {
        username: credForm.username.trim(),
        password: credForm.password || undefined,
      });
      setNotice(`Login credentials updated for "${credMember.fullName}".`);
      setCredMember(null);
      await loadMembers();
    } catch (err) {
      setCredError(err.response?.data?.message || 'Unable to update login credentials.');
    } finally {
      setSavingCreds(false);
    }
  }

  async function handleDelete(member) {
    const confirmed = window.confirm(
      `Delete Secretariat Member "${member.fullName}"? This will also remove their Secretariat Member Dashboard login and attendance history.`
    );
    if (!confirmed) return;

    try {
      setError('');
      await api.delete(`/sector/secretariat-members/${member._id}`);
      setNotice(`Deleted "${member.fullName}".`);
      await loadMembers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete member.');
    }
  }

  async function copyUsername(member) {
    if (!member.username) return;
    try {
      await navigator.clipboard.writeText(member.username);
      setCopiedId(member._id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <PortalLayout pageTitle="Secretariat Members & Credentials">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sector Secretariat Members</h2>
          <p className="text-sm text-slate-500">
            Add Secretariat Members to automatically provision their personal Secretariat Member Dashboard &amp; login credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateForm(INITIAL_CREATE_FORM);
            setCreateError('');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Secretariat Member</span>
        </button>
      </div>

      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Loading secretariat members...
          </div>
        ) : members.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            No secretariat members added yet. Click &ldquo;Add Secretariat Member&rdquo; to provision the first member dashboard.
          </div>
        ) : (
          members.map((member) => {
            const stats = member.attendanceStats || { present: 0, absent: 0, excused: 0, total: 0 };
            return (
              <div
                key={member._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                        <UserCheck className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{member.fullName}</h3>
                        <span className="inline-block mt-0.5 text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {member.designation}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Phone className="h-4 w-4 text-slate-400" />
                        Phone
                      </span>
                      <span className="font-medium text-slate-800">{member.phone}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <KeyRound className="h-4 w-4 text-slate-400" />
                        Login Username
                      </span>
                      {member.username ? (
                        <button
                          type="button"
                          onClick={() => copyUsername(member)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono text-xs transition-colors cursor-pointer"
                          title="Copy username"
                        >
                          <span>{member.username}</span>
                          {copiedId === member._id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 text-slate-500" />
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-amber-600 font-medium">Not provisioned</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500 text-xs">Attendance</span>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                          {stats.present} P
                        </span>
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                          {stats.absent} A
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                          {stats.excused} E
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions: Edit Profile, Separate Update Credentials, Delete */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(member)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCredModal(member)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-xs font-semibold text-teal-800 transition-colors cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Update Credentials</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openBotModal(member)}
                    className="inline-flex items-center justify-center p-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                    title={`Send message via ${botName} bot`}
                  >
                    <Bot className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(member)}
                    className="inline-flex items-center justify-center p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete member"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal 1: Create Secretariat Member + Provision Dashboard */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Add Secretariat Member</h3>
                  <p className="text-xs text-slate-500">Auto-provisions Member Dashboard &amp; login</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={createForm.fullName}
                  onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                  placeholder="e.g. Abdul Rahman K"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Designation / Role *
                </label>
                <select
                  required
                  value={createForm.designation}
                  onChange={(e) => setCreateForm({ ...createForm, designation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {SECRETARIAT_DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="e.g. 9847055101"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-teal-800 mb-2.5">
                  Secretariat Member Dashboard Login Credentials
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Login Username / Email *
                    </label>
                    <input
                      type="text"
                      required
                      value={createForm.username}
                      onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                      placeholder="e.g. sec_rahman or rahman@ssf.org"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={createForm.password}
                      onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                      placeholder="Minimum 4 characters"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Automated Bot Notification (SSF PUTHUR) */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-teal-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createForm.sendBotNotification}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, sendBotNotification: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
                  />
                  <Bot className="h-4 w-4 text-teal-700" />
                  <span>Send notification via {botName} Bot</span>
                </label>

                {createForm.sendBotNotification && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Custom Bot Message (sent to registered phone)
                    </label>
                    <textarea
                      rows={2}
                      value={createForm.customMessage}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, customMessage: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {creating ? 'Provisioning...' : 'Create Member & Dashboard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Profile Details */}
      {editMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Edit Member Profile</h3>
              <button
                type="button"
                onClick={() => setEditMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Designation / Role *
                </label>
                <select
                  required
                  value={editForm.designation}
                  onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {SECRETARIAT_DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditMember(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editing}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {editing ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Separate Credential Update (Username & Password Management) */}
      {credMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Update Login Credentials</h3>
                  <p className="text-xs text-slate-500">{credMember.fullName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCredMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {credError && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {credError}
              </div>
            )}

            <form onSubmit={handleCredSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Login Username / Email
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={credForm.username}
                    onChange={(e) => setCredForm({ ...credForm, username: e.target.value })}
                    placeholder="Enter new username"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  New Password (leave blank to keep current)
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={credForm.password}
                    onChange={(e) => setCredForm({ ...credForm, password: e.target.value })}
                    placeholder="Minimum 4 characters"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCredMember(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCreds}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {savingCreds ? 'Updating...' : 'Save Credentials'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Send Custom Message via SSF PUTHUR Bot */}
      {botMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Send {botName} Bot Message</h3>
                  <p className="text-xs text-slate-500">
                    To: {botMember.fullName} ({botMember.phone})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBotMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {botError && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {botError}
              </div>
            )}

            <form onSubmit={handleSendBotMessage} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Custom Message *
                </label>
                <textarea
                  rows={4}
                  required
                  value={botMessage}
                  onChange={(e) => setBotMessage(e.target.value)}
                  placeholder="Type your custom notification message..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBotMember(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingBot}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>{sendingBot ? 'Sending...' : `Send via ${botName}`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
