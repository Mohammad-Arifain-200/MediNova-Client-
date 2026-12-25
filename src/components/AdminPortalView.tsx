import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Eye,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Shield,
  ShieldCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { AdminDoctorApplication, CITIES } from '../data/mockData';
import {
  AdminAnalytics,
  apiRequest,
  AuthUser,
  EnrichedAppointment,
  PaymentRecord,
  SupportTicket,
} from '../lib/api';
import { useLiveSync } from '../lib/liveSync';
import { Department, Doctor } from '../types/telehealth';
import { useToast } from './ToastProvider';

interface AdminPortalViewProps {
  appointments: EnrichedAppointment[];
  onDoctorsRefresh: () => void;
}

type AdminTab =
  | 'overview'
  | 'approvals'
  | 'doctors'
  | 'departments'
  | 'payments'
  | 'tickets'
  | 'users';

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'approvals', label: 'Approvals', icon: ShieldCheck },
  { id: 'doctors', label: 'Specialists', icon: Activity },
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'payments', label: 'Transactions', icon: CreditCard },
  { id: 'tickets', label: 'Support Tickets', icon: MessageSquare },
  { id: 'users', label: 'Users & Roles', icon: Users },
];

export function AdminPortalView({ appointments, onDoctorsRefresh }: AdminPortalViewProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [applications, setApplications] = useState<AdminDoctorApplication[]>([]);
  const [doctors, setDoctors] = useState<(Doctor & { verified?: boolean; suspended?: boolean })[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [inspectApp, setInspectApp] = useState<AdminDoctorApplication | null>(null);

  // Add specialist form
  const [docName, setDocName] = useState('');
  const [docDeptId, setDocDeptId] = useState('cardiology');
  const [docHospital, setDocHospital] = useState('');
  const [docCity, setDocCity] = useState('Dhaka');
  const [docFee, setDocFee] = useState('1200');
  const [docBmdc, setDocBmdc] = useState('');

  // Add department form
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptFeeRange, setDeptFeeRange] = useState('৳800 – ৳1,500');
  const [deptConditions, setDeptConditions] = useState('');

  const loadAll = useCallback(() => {
    apiRequest<AdminAnalytics>('/api/admin/analytics').then(setAnalytics).catch(() => {});
    apiRequest<{ items: AdminDoctorApplication[] }>('/api/admin/applications')
      .then((r) => setApplications(r.items))
      .catch(() => {});
    apiRequest<{ items: (Doctor & { verified?: boolean; suspended?: boolean })[] }>(
      '/api/doctors?includeSuspended=true&limit=200'
    )
      .then((r) => setDoctors(r.items))
      .catch(() => {});
    apiRequest<{ items: Department[] }>('/api/departments')
      .then((r) => setDepartments(r.items))
      .catch(() => {});
    apiRequest<{ items: PaymentRecord[] }>('/api/payments')
      .then((r) => setPayments(r.items))
      .catch(() => {});
    apiRequest<{ items: SupportTicket[] }>('/api/admin/tickets')
      .then((r) => setTickets(r.items))
      .catch(() => {});
    apiRequest<{ items: AuthUser[] }>('/api/admin/users')
      .then((r) => setUsers(r.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAll();
  }, [appointments.length, loadAll]);

  // Real-time sync when patients book/pay/submit tickets or doctors edit slots
  useLiveSync(['all'], () => {
    loadAll();
    onDoctorsRefresh();
  });

  const handleDecision = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await apiRequest(`/api/admin/applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Application marked as ${status} and synced live.`, 'success');
      setInspectApp(null);
      loadAll();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const handleDoctorToggle = async (
    docId: string,
    patch: { verified?: boolean; suspended?: boolean }
  ) => {
    try {
      await apiRequest(`/api/admin/doctors/${docId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      showToast('Specialist status updated live.', 'success');
      loadAll();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    const matchedDept = departments.find((d) => d.id === docDeptId);
    try {
      await apiRequest('/api/admin/doctors', {
        method: 'POST',
        body: JSON.stringify({
          name: docName.trim(),
          departmentId: docDeptId,
          specialty: matchedDept?.name || 'General Medicine',
          hospital: docHospital.trim() || 'MediNova Partner Clinic',
          city: docCity,
          fee: Number(docFee) || 1200,
          bmdcReg: docBmdc.trim(),
        }),
      });
      showToast('New verified specialist published across all portals.', 'success');
      setDocName('');
      setDocHospital('');
      setDocBmdc('');
      loadAll();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add specialist.', 'error');
    }
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim() || !deptDesc.trim()) return;
    try {
      await apiRequest('/api/admin/departments', {
        method: 'POST',
        body: JSON.stringify({
          name: deptName.trim(),
          description: deptDesc.trim(),
          feeRange: deptFeeRange.trim(),
          commonConditions: deptConditions.trim(),
        }),
      });
      showToast('Department added and synced to homepage & directory.', 'success');
      setDeptName('');
      setDeptDesc('');
      setDeptConditions('');
      loadAll();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add department.', 'error');
    }
  };

  const handleRoleChange = async (userId: string, role: 'patient' | 'doctor' | 'admin') => {
    try {
      await apiRequest(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      showToast('User role updated.', 'success');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update role.', 'error');
    }
  };

  const handleTicketResolve = async (ticketId: string, status: 'Open' | 'Resolved') => {
    try {
      await apiRequest(`/api/admin/tickets/${ticketId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Ticket marked ${status}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update ticket.', 'error');
    }
  };

  const maxSpecialtyRev = Math.max(
    1,
    ...(analytics?.topSpecialties.map((s) => s.revenue) ?? [1])
  );

  return (
    <div className="bg-[#f4f8fc] dark:bg-[#08111f] min-h-[calc(100vh-72px)] py-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dbe7f4] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0b1f3a] to-[#0d9488] text-white flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-bold text-[#0b1f3a] dark:text-white truncate">
                  Admin Operations
                </p>
                <p className="text-xs text-[#0d9488] font-semibold">Live Sync Active</p>
              </div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#eef5fc] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] font-semibold'
                        : 'text-[#4c617d] dark:text-slate-300 hover:bg-[#f4f8fc] dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-9 space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Platform Revenue',
                value: `৳${(analytics?.totalRevenue ?? 0).toLocaleString()}`,
                icon: Wallet,
                accent: 'text-[#0d9488] dark:text-[#2dd4bf]',
              },
              {
                label: 'Verified Specialists',
                value: `${analytics?.verifiedDoctors ?? 0}/${analytics?.totalDoctors ?? 0}`,
                icon: ShieldCheck,
                accent: 'text-[#124d8c] dark:text-[#60a5fa]',
              },
              {
                label: 'Active Bookings',
                value: String(analytics?.activeAppointments ?? appointments.length),
                icon: Calendar,
                accent: 'text-[#0284c7] dark:text-sky-400',
              },
              {
                label: 'Pending Approvals',
                value: String(analytics?.pendingApplications ?? 0),
                icon: CheckCircle2,
                accent: 'text-amber-600 dark:text-amber-400',
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-4 card-surface"
                >
                  <div className="flex items-center justify-between text-xs text-[#586d8a] dark:text-slate-400">
                    <span>{stat.label}</span>
                    <Icon className="w-4 h-4 text-[#0d9488]" />
                  </div>
                  <p className={`font-display text-2xl font-extrabold tabular-nums mt-1 ${stat.accent}`}>
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  Revenue by Top Specialty
                </h2>
                <div className="space-y-3">
                  {(analytics?.topSpecialties ?? []).map((item) => (
                    <div key={item.specialty} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#0b1f3a] dark:text-white">
                          {item.specialty} ({item.bookings})
                        </span>
                        <span className="font-bold text-[#0d9488] tabular-nums">
                          ৳{item.revenue.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eaf1f9] dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#124d8c] to-[#0d9488]"
                          style={{
                            width: `${Math.max(8, Math.round((item.revenue / maxSpecialtyRev) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  Latest Platform Bookings
                </h2>
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {appointments.slice(0, 6).map((apt) => (
                    <div
                      key={apt.id}
                      className="rounded-xl border border-[#e3edf7] dark:border-slate-700 bg-[#fafdff] dark:bg-[#0b1629] p-3 flex items-center justify-between text-xs gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0b1f3a] dark:text-white truncate">
                          {apt.doctorName} · {apt.patientName || 'Patient'}
                        </p>
                        <p className="text-[#556b88] dark:text-slate-400">
                          {apt.date} · {apt.time} · {apt.status}
                        </p>
                      </div>
                      <span className="font-bold text-[#124d8c] dark:text-[#60a5fa] tabular-nums shrink-0">
                        ৳{apt.fee.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Approvals Tab */}
          {activeTab === 'approvals' && (
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                Doctor Credential &amp; License Queue
              </h2>
              <div className="space-y-3">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="rounded-xl border border-[#e3edf7] dark:border-slate-700 bg-[#fafdff] dark:bg-[#0b1629] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-[15px] text-[#0b1f3a] dark:text-white">
                        {app.name}{' '}
                        <span className="text-xs font-semibold text-[#0d9488]">
                          · BMDC {app.bmdcReg}
                        </span>
                      </p>
                      <p className="text-xs text-[#556b88] dark:text-slate-400">
                        {app.specialty} · {app.hospital}, {app.city} · Fee ৳{app.fee} · Status: {app.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setInspectApp(app)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#d6e4f4] dark:border-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                      {app.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDecision(app.id, 'Approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0d9488] text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(app.id, 'Rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Specialists Tab + Add New Specialist */}
          {activeTab === 'doctors' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddDoctor}
                className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3"
              >
                <h2 className="font-display text-base font-bold text-[#0b1f3a] dark:text-white">
                  Add Verified Specialist (Syncs Live to Patient &amp; Doctor Portals)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                  <input
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Dr. Full Name"
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <select
                    value={docDeptId}
                    onChange={(e) => setDocDeptId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={docCity}
                    onChange={(e) => setDocCity(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={200}
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                    placeholder="Fee"
                    className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                  <input
                    value={docHospital}
                    onChange={(e) => setDocHospital(e.target.value)}
                    placeholder="Clinic / Hospital Name"
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <input
                    value={docBmdc}
                    onChange={(e) => setDocBmdc(e.target.value)}
                    placeholder="BMDC Reg (e.g. A-71234)"
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                </div>
              </form>

              <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  All Specialists ({doctors.length})
                </h2>
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {doctors.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-[#e3edf7] dark:border-slate-700 bg-[#fafdff] dark:bg-[#0b1629] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#0b1f3a] dark:text-white">{d.name}</p>
                        <p className="text-[#556b88] dark:text-slate-400">
                          {d.specialty} · {d.city} · BMDC {d.bmdcReg} · ৳{d.fee}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDoctorToggle(d.id, { verified: !d.verified })}
                          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                            d.verified
                              ? 'bg-[#e7f7f5] text-[#0f766e]'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {d.verified ? 'Verified' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDoctorToggle(d.id, { suspended: !d.suspended })}
                          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                            d.suspended
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {d.suspended ? 'Reactivate' : 'Suspend'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Departments Tab */}
          {activeTab === 'departments' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddDepartment}
                className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3"
              >
                <h2 className="font-display text-base font-bold text-[#0b1f3a] dark:text-white">
                  Add New Clinical Department
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    required
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    placeholder="Department Name"
                    className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <input
                    value={deptFeeRange}
                    onChange={(e) => setDeptFeeRange(e.target.value)}
                    placeholder="Fee Range (৳800 – ৳1,500)"
                    className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <input
                    value={deptConditions}
                    onChange={(e) => setDeptConditions(e.target.value)}
                    placeholder="Conditions (comma separated)"
                    className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <input
                    required
                    value={deptDesc}
                    onChange={(e) => setDeptDesc(e.target.value)}
                    placeholder="Short clinical description..."
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#124d8c] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Department
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {departments.map((dept) => (
                  <div
                    key={dept.id}
                    className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-4 card-surface space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-[#0b1f3a] dark:text-white">
                        {dept.name}
                      </h3>
                      <span className="text-xs font-bold text-[#0d9488] tabular-nums">
                        {dept.doctorCount} doctors
                      </span>
                    </div>
                    <p className="text-xs text-[#556b88] dark:text-slate-400 line-clamp-2">
                      {dept.description}
                    </p>
                    <p className="text-[11.5px] font-semibold text-[#124d8c] dark:text-[#60a5fa]">
                      {dept.feeRange} · {dept.avgWait} avg wait
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transactions Audit */}
          {activeTab === 'payments' && (
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3 overflow-x-auto">
              <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                Stripe Transaction Audit
              </h2>
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#e5edf7] dark:border-slate-800 text-[#556b88]">
                    <th className="py-2 pr-3">Txn ID</th>
                    <th className="py-2 pr-3">Patient</th>
                    <th className="py-2 pr-3">Doctor</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-[#f0f5fb] dark:border-slate-800/60">
                      <td className="py-2.5 pr-3 font-mono">{p.txnId}</td>
                      <td className="py-2.5 pr-3">{p.patientName}</td>
                      <td className="py-2.5 pr-3">{p.doctorName}</td>
                      <td className="py-2.5 pr-3">{p.method}</td>
                      <td className="py-2.5 pr-3 font-bold tabular-nums">৳{p.amount.toLocaleString()}</td>
                      <td className="py-2.5">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Support Tickets */}
          {activeTab === 'tickets' && (
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                Support Tickets
              </h2>
              {tickets.length === 0 ? (
                <p className="text-sm text-[#586d8a] py-6 text-center">No support tickets submitted yet.</p>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#e3edf7] dark:border-slate-700 bg-[#fafdff] dark:bg-[#0b1629] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-[#0b1f3a] dark:text-white">{t.subject}</p>
                      <p className="text-[#556b88] dark:text-slate-400">
                        {t.name} ({t.email}) · {t.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTicketResolve(t.id, t.status === 'Open' ? 'Resolved' : 'Open')}
                      className="px-3 py-1.5 rounded-lg bg-[#124d8c] text-white font-semibold shrink-0 cursor-pointer"
                    >
                      {t.status === 'Open' ? 'Mark Resolved' : 'Reopen'}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Users & Role Management */}
          {activeTab === 'users' && (
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-3 overflow-x-auto">
              <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                Registered Users &amp; Role Control
              </h2>
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#e5edf7] dark:border-slate-800 text-[#556b88]">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">City</th>
                    <th className="py-2">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-[#f0f5fb] dark:border-slate-800/60">
                      <td className="py-2.5 pr-3 font-semibold">{u.name}</td>
                      <td className="py-2.5 pr-3">{u.email}</td>
                      <td className="py-2.5 pr-3">{u.city || 'Dhaka'}</td>
                      <td className="py-2.5">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as 'patient' | 'doctor' | 'admin')
                          }
                          aria-label={`Change role for ${u.name}`}
                          className="px-2.5 py-1 rounded-lg border border-[#d6e4f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs font-semibold capitalize"
                        >
                          <option value="patient">patient</option>
                          <option value="doctor">doctor</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* License Inspection Modal */}
      {inspectApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <h3 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                License Inspection · {inspectApp.name}
              </h3>
              <button
                type="button"
                onClick={() => setInspectApp(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-[#334b6b] dark:text-slate-300">
              <p><strong>BMDC Registration:</strong> {inspectApp.bmdcReg}</p>
              <p><strong>Specialty:</strong> {inspectApp.specialty}</p>
              <p><strong>Clinic / Hospital:</strong> {inspectApp.hospital}</p>
              <p><strong>City:</strong> {inspectApp.city}</p>
              <p><strong>Proposed Fee:</strong> ৳{inspectApp.fee.toLocaleString()}</p>
              <p><strong>Submitted:</strong> {inspectApp.submittedAt}</p>
              <p><strong>Status:</strong> {inspectApp.status}</p>
            </div>
            {inspectApp.status === 'Pending' && (
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleDecision(inspectApp.id, 'Rejected')}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(inspectApp.id, 'Approved')}
                  className="px-4 py-2 rounded-xl bg-[#0d9488] text-white text-sm font-semibold cursor-pointer"
                >
                  Approve &amp; Verify
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
