import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  LogOut,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../lib/api';
import { formatInr } from '../shared/hackathonLogic';
import { isSafeHttpUrl } from '../shared/validation';
import type {
  AdminDashboardStats,
  EventConfig,
  PaymentStatus,
  RegistrationRecord,
} from '../shared/types';

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'SUCCESSFUL', label: 'Successful' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REFUNDED', label: 'Refunded' },
];

function getStatusTextClass(status: PaymentStatus): string {
  switch (status) {
    case 'SUCCESSFUL':
      return 'text-emerald-300';
    case 'PENDING':
      return 'text-amber-300';
    case 'FAILED':
      return 'text-rose-300';
    case 'CANCELLED':
      return 'text-slate-400';
    case 'REFUNDED':
      return 'text-violet-300';
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AdminPage() {
  const { adminToken, adminUser, setAdminSession, clearAdminSession, setConfigDirectly } = useAppContext();

  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Auth form fields
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'registrations' | 'settings'>('registrations');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dataLoading, setDataLoading] = useState(false);
  const [dashboardMsg, setDashboardMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Detail modal
  const [selected, setSelected] = useState<RegistrationRecord | null>(null);
  const [editStatus, setEditStatus] = useState<PaymentStatus>('PENDING');
  const [editNotes, setEditNotes] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<EventConfig | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      try {
        const res = await api.getAdminAuthStatus();
        if (!active) return;
        setSetupRequired(res.setupRequired);
      } catch {
        // leave default
      } finally {
        if (active) setAuthStatusLoading(false);
      }
    }
    void checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!adminToken) return;
    setDataLoading(true);
    try {
      const [overview, list] = await Promise.all([
        api.getAdminOverview(adminToken),
        api.getAdminRegistrations(adminToken, search, statusFilter),
      ]);
      setStats(overview.stats);
      setConfigDirectly(overview.config);
      setSettingsForm((prev) => prev ?? overview.config);
      setRegistrations(list.registrations);
    } catch (err) {
      setDashboardMsg({ type: 'error', text: (err as Error).message || 'Failed to load dashboard data.' });
    } finally {
      setDataLoading(false);
    }
  }, [adminToken, search, statusFilter, setConfigDirectly]);

  useEffect(() => {
    if (adminToken) {
      void loadDashboard();
    }
  }, [adminToken, loadDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = setupRequired
        ? await api.bootstrapAdmin({ name: authName, email: authEmail, password: authPassword })
        : await api.loginAdmin({ email: authEmail, password: authPassword });
      setAdminSession(res.token, res.admin);
      setSetupRequired(false);
      setAuthPassword('');
    } catch (err) {
      setAuthError((err as Error).message || 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!adminToken) return;
    setDashboardMsg(null);
    try {
      const blob = await api.downloadCsv(adminToken);
      triggerBlobDownload(blob, 'drunix-2026-registrations.csv');
      setDashboardMsg({ type: 'success', text: 'CSV export downloaded.' });
    } catch (err) {
      setDashboardMsg({ type: 'error', text: (err as Error).message || 'CSV export failed.' });
    }
  };

  const openDetail = (record: RegistrationRecord) => {
    setSelected(record);
    setEditStatus(record.paymentStatus);
    setEditNotes(record.adminNotes || '');
  };

  const handleSaveDetail = async () => {
    if (!adminToken || !selected) return;
    setSavingDetail(true);
    setDashboardMsg(null);
    try {
      const res = await api.updateAdminRegistration(adminToken, selected.registrationId, {
        paymentStatus: editStatus,
        adminNotes: editNotes,
      });
      setSelected(res.registration);
      setDashboardMsg({
        type: 'success',
        text: `Updated ${selected.registrationId} to ${res.registration.paymentStatus}.`,
      });
      await loadDashboard();
    } catch (err) {
      setDashboardMsg({ type: 'error', text: (err as Error).message || 'Update failed.' });
    } finally {
      setSavingDetail(false);
    }
  };

  const handleDownloadAdminPdf = async (record: RegistrationRecord) => {
    if (!adminToken) return;
    try {
      const blob = await api.downloadReceiptPdf(record.registrationId, 'registration', undefined, adminToken);
      triggerBlobDownload(blob, `${record.registrationId}-registration.pdf`);
    } catch (err) {
      setDashboardMsg({ type: 'error', text: (err as Error).message || 'Failed to download PDF.' });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !settingsForm) return;
    setSavingSettings(true);
    setDashboardMsg(null);
    try {
      const updated = await api.updateAdminConfig(adminToken, {
        eventName: settingsForm.eventName,
        tagline: settingsForm.tagline,
        venue: settingsForm.venue,
        mode: settingsForm.mode,
        minTeamSize: Number(settingsForm.minTeamSize),
        maxTeamSize: Number(settingsForm.maxTeamSize),
        registrationFeeInr: Number(settingsForm.registrationFeeInr),
        feeMode: settingsForm.feeMode,
        taxPercent: Number(settingsForm.taxPercent),
        registrationOpen: settingsForm.registrationOpen,
        supportEmail: settingsForm.supportEmail,
        supportPhone: settingsForm.supportPhone,
        prizePoolTotal: settingsForm.prizePoolTotal,
        eventDateIso: settingsForm.eventDateIso,
      });
      setConfigDirectly(updated);
      setSettingsForm(updated);
      setDashboardMsg({ type: 'success', text: 'Event configuration saved.' });
    } catch (err) {
      setDashboardMsg({ type: 'error', text: (err as Error).message || 'Failed to save event settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-white/15 bg-[#070B16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]';

  // --- AUTH GATE ---
  if (!adminToken) {
    return (
      <main className="min-h-[80vh] flex items-center justify-center bg-[#05070D] px-5 py-16">
        <div className="glass-surface w-full max-w-md rounded-2xl p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#2563EB]/15">
              <Lock className="h-5 w-5 text-[#93C5FD]" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              {authStatusLoading
                ? 'Checking Access...'
                : setupRequired
                ? 'First-Run Admin Setup'
                : 'Organizer Sign In'}
            </h1>
            <p className="text-sm text-slate-400">
              {setupRequired
                ? 'Create the primary administrator account for DRUNIX Hackathon 2026. This setup locks once claimed.'
                : 'Sign in with your authorized administrator credentials.'}
            </p>
          </div>

          {authError && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {!authStatusLoading && (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {setupRequired && (
                <div>
                  <label htmlFor="admin-name" className="block text-sm font-medium text-slate-200">
                    Administrator Name
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. Lead Coordinator"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label htmlFor="admin-email" className="block text-sm font-medium text-slate-200">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@drunix2026.org"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-slate-200">
                  {setupRequired ? 'Create Strong Password (min 8 chars)' : 'Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={setupRequired ? 8 : 1}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white cta-glow disabled:opacity-60"
              >
                {authSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{setupRequired ? 'Claim Admin Account' : 'Sign In to Dashboard'}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  // --- AUTHENTICATED DASHBOARD ---
  return (
    <main className="min-h-[82vh] py-10 sm:py-12 bg-[#05070D]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-8">
        {/* Top Admin Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Signed in as {adminUser?.name} · {adminUser?.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0F1F] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('registrations')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'registrations' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Registrations</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'settings' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Event Settings</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                clearAdminSession();
                setSelected(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {dashboardMsg && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
              dashboardMsg.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {dashboardMsg.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{dashboardMsg.text}</span>
          </div>
        )}

        {/* KPI Cards */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="glass-surface rounded-xl p-5">
              <div className="text-xs text-slate-400">Total Registrations</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {stats.totalRegistrations}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.totalParticipants} total participants
              </div>
            </div>
            <div className="glass-surface rounded-xl p-5">
              <div className="text-xs text-slate-400">Paid Registrations</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-emerald-300 tabular-nums">
                {stats.paidRegistrations}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                Verified payments
              </div>
            </div>
            <div className="glass-surface rounded-xl p-5">
              <div className="text-xs text-slate-400">Pending Registrations</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-amber-300 tabular-nums">
                {stats.pendingRegistrations}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.failedOrCancelled} failed/cancelled
              </div>
            </div>
            <div className="glass-surface rounded-xl p-5">
              <div className="text-xs text-slate-400">Collected Revenue</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#93C5FD] tabular-nums">
                {formatInr(stats.totalRevenueInr)}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.refundedRegistrations} refunded
              </div>
            </div>
          </div>
        )}

        {/* TAB: REGISTRATIONS */}
        {activeTab === 'registrations' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative max-w-md w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="search"
                  aria-label="Search registrations"
                  placeholder="Search by ID, team name, email, or college..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#080C17] py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#080C17] p-1">
                {STATUS_FILTERS.map((sf) => (
                  <button
                    key={sf.value}
                    type="button"
                    onClick={() => setStatusFilter(sf.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === sf.value
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-surface overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-[#0A1021] text-xs font-medium text-slate-400">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Registration ID</th>
                      <th className="px-4 py-3 whitespace-nowrap">Team &amp; Leader</th>
                      <th className="px-4 py-3 whitespace-nowrap">College</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">Members</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">Amount</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {dataLoading && registrations.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                          <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#60A5FA]" />
                        </td>
                      </tr>
                    ) : registrations.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                          No registrations match your current search or filter.
                        </td>
                      </tr>
                    ) : (
                      registrations.map((reg) => (
                        <tr key={reg.registrationId} className="hover:bg-white/[0.03] transition-colors">
                          <td className="px-4 py-3 font-mono text-xs text-[#93C5FD] whitespace-nowrap">
                            {reg.registrationId}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-white">{reg.teamInfo.teamName}</div>
                            <div className="text-xs text-slate-400">
                              {reg.teamInfo.leaderName} · {reg.teamInfo.leaderEmail}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-300 max-w-[220px] truncate">
                            {reg.teamInfo.college}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-200">
                            {reg.members.length}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-white whitespace-nowrap">
                            {formatInr(reg.feeBreakdown.totalAmountInr)}
                          </td>
                          <td className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${getStatusTextClass(reg.paymentStatus)}`}>
                            {reg.paymentStatus}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openDetail(reg)}
                              className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: EVENT SETTINGS */}
        {activeTab === 'settings' && settingsForm && (
          <form onSubmit={handleSaveSettings} className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">Event &amp; Fee Configuration</h2>
              <p className="mt-1 text-sm text-slate-400">
                Changes apply immediately to the homepage, registration form validation, and payment breakdowns.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="cfg-name" className="block text-xs font-medium text-slate-300">Event Name</label>
                <input
                  id="cfg-name"
                  type="text"
                  value={settingsForm.eventName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, eventName: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cfg-tagline" className="block text-xs font-medium text-slate-300">Tagline</label>
                <input
                  id="cfg-tagline"
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-fee" className="block text-xs font-medium text-slate-300">Registration Fee (INR)</label>
                <input
                  id="cfg-fee"
                  type="number"
                  min={0}
                  value={settingsForm.registrationFeeInr}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, registrationFeeInr: Number(e.target.value) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-feemode" className="block text-xs font-medium text-slate-300">Fee Mode</label>
                <select
                  id="cfg-feemode"
                  value={settingsForm.feeMode}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      feeMode: e.target.value === 'PER_MEMBER' ? 'PER_MEMBER' : 'PER_TEAM',
                    })
                  }
                  className={inputClass}
                >
                  <option value="PER_TEAM">Flat per Team</option>
                  <option value="PER_MEMBER">Per Member</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-tax" className="block text-xs font-medium text-slate-300">Tax / GST (%)</label>
                <input
                  id="cfg-tax"
                  type="number"
                  min={0}
                  max={30}
                  value={settingsForm.taxPercent}
                  onChange={(e) => setSettingsForm({ ...settingsForm, taxPercent: Number(e.target.value) })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-min" className="block text-xs font-medium text-slate-300">Min Team Size</label>
                <input
                  id="cfg-min"
                  type="number"
                  min={1}
                  max={6}
                  value={settingsForm.minTeamSize}
                  onChange={(e) => setSettingsForm({ ...settingsForm, minTeamSize: Number(e.target.value) })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-max" className="block text-xs font-medium text-slate-300">Max Team Size</label>
                <input
                  id="cfg-max"
                  type="number"
                  min={1}
                  max={10}
                  value={settingsForm.maxTeamSize}
                  onChange={(e) => setSettingsForm({ ...settingsForm, maxTeamSize: Number(e.target.value) })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-prize" className="block text-xs font-medium text-slate-300">Prize Pool Display</label>
                <input
                  id="cfg-prize"
                  type="text"
                  value={settingsForm.prizePoolTotal}
                  onChange={(e) => setSettingsForm({ ...settingsForm, prizePoolTotal: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cfg-venue" className="block text-xs font-medium text-slate-300">Venue</label>
                <input
                  id="cfg-venue"
                  type="text"
                  value={settingsForm.venue}
                  onChange={(e) => setSettingsForm({ ...settingsForm, venue: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-date" className="block text-xs font-medium text-slate-300">Event Start ISO</label>
                <input
                  id="cfg-date"
                  type="text"
                  value={settingsForm.eventDateIso}
                  onChange={(e) => setSettingsForm({ ...settingsForm, eventDateIso: e.target.value })}
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              <div>
                <label htmlFor="cfg-email" className="block text-xs font-medium text-slate-300">Support Email</label>
                <input
                  id="cfg-email"
                  type="email"
                  value={settingsForm.supportEmail}
                  onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-phone" className="block text-xs font-medium text-slate-300">Support Phone</label>
                <input
                  id="cfg-phone"
                  type="text"
                  value={settingsForm.supportPhone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <label className="inline-flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.registrationOpen}
                  onChange={(e) => setSettingsForm({ ...settingsForm, registrationOpen: e.target.checked })}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span>Accepting new team registrations</span>
              </label>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold text-white cta-glow disabled:opacity-60"
              >
                {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Settings</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* DETAIL MODAL */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Registration details for ${selected.teamInfo.teamName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="glass-surface max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-xs text-[#93C5FD]">{selected.registrationId}</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {selected.teamInfo.teamName}
                </h2>
                <p className="text-sm text-slate-400">
                  {selected.teamInfo.college} · {selected.teamInfo.city}, {selected.teamInfo.state}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close registration details"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 text-sm">
              <div className="space-y-2">
                <h3 className="font-semibold text-white">Track &amp; Background</h3>
                <p className="text-slate-300">{selected.additionalInfo.preferredTheme}</p>
                <p className="text-xs text-slate-400">Skills: {selected.additionalInfo.technicalSkills}</p>
                <p className="text-xs text-slate-400">Languages: {selected.additionalInfo.programmingLanguages}</p>
                <p className="text-xs text-slate-400">Prior Hackathon: {selected.additionalInfo.hasPreviousExperience}</p>
                {selected.additionalInfo.githubUrl && isSafeHttpUrl(selected.additionalInfo.githubUrl) && (
                  <a
                    href={selected.additionalInfo.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs text-[#60A5FA] underline underline-offset-2"
                  >
                    GitHub Profile
                  </a>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-white">Payment Information</h3>
                <p className="font-mono text-white tabular-nums">
                  {formatInr(selected.feeBreakdown.totalAmountInr)} ({selected.feeBreakdown.currency})
                </p>
                <p className="text-xs text-slate-400">Order ID: {selected.payment.orderId || 'Not initiated'}</p>
                <p className="text-xs text-slate-400">Transaction ID: {selected.payment.paymentId || 'Pending'}</p>
                <p className="text-xs text-slate-400">
                  Signature Verified: {selected.payment.signatureVerified ? 'Yes' : 'No'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">Team Roster ({selected.members.length})</h3>
              <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#070B16]/70">
                {selected.members.map((m, idx) => (
                  <div key={`${m.email}-${idx}`} className="p-3.5 text-xs sm:text-sm flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="font-medium text-white">{m.fullName}</span>
                      {m.isLeader && <span className="ml-2 text-xs text-[#93C5FD]">(Leader)</span>}
                      <div className="text-xs text-slate-400">{m.email} · {m.phone}</div>
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      {m.collegeId} · {m.department}, {m.yearOfStudy}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 border-t border-white/10 pt-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="detail-status" className="block text-xs font-medium text-slate-300">
                    Update Payment Status
                  </label>
                  <select
                    id="detail-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as PaymentStatus)}
                    className={inputClass}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="SUCCESSFUL">SUCCESSFUL</option>
                    <option value="FAILED">FAILED</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="REFUNDED">REFUNDED</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="detail-notes" className="block text-xs font-medium text-slate-300">
                    Organizer Notes
                  </label>
                  <input
                    id="detail-notes"
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Optional reconciliation note..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleDownloadAdminPdf(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={handleSaveDetail}
                  className="inline-flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-semibold text-white cta-glow disabled:opacity-60"
                >
                  {savingDetail && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
