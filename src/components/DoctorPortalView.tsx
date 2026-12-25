import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Edit3,
  FilePlus2,
  LayoutDashboard,
  Plus,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { apiRequest, AuthUser, EnrichedAppointment, OperatorAnalytics } from '../lib/api';
import { useLiveSync } from '../lib/liveSync';
import { ConsultationMode, Doctor, TimeSlot } from '../types/telehealth';
import { DoctorAvatar } from './DoctorAvatar';
import { useToast } from './ToastProvider';

interface DoctorPortalViewProps {
  user: AuthUser;
  doctors: Doctor[];
  onStartVideoForQueue: (patientName: string) => void;
  onDoctorsRefresh: () => void;
}

type DoctorTab = 'overview' | 'slots' | 'queue' | 'analytics';

const SIDEBAR_ITEMS: { id: DoctorTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'queue', label: 'Patient Queue', icon: Users },
  { id: 'slots', label: 'Schedule & Slots', icon: Calendar },
  { id: 'analytics', label: 'Analytics & Earnings', icon: BarChart3 },
];

export function DoctorPortalView({
  user,
  doctors,
  onStartVideoForQueue,
  onDoctorsRefresh,
}: DoctorPortalViewProps) {
  const { showToast } = useToast();
  const doctor = doctors.find((d) => d.id === user.doctorId) ?? doctors[0];
  const [activeTab, setActiveTab] = useState<DoctorTab>('overview');

  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>(doctor?.slots ?? []);
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);

  // Add / Edit Slot Form
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotDate, setSlotDate] = useState('21 Dec 2026');
  const [slotDay, setSlotDay] = useState('Mon');
  const [slotTime, setSlotTime] = useState('5:30 PM');
  const [slotMode, setSlotMode] = useState<ConsultationMode>('Online Video');
  const [slotFee, setSlotFee] = useState(String(doctor?.fee ?? 1000));
  const [savingSlot, setSavingSlot] = useState(false);

  // Prescription modal
  const [notePatient, setNotePatient] = useState<EnrichedAppointment | null>(null);
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxAdvice, setRxAdvice] = useState('');

  const loadPortalData = useCallback(() => {
    apiRequest<{ items: EnrichedAppointment[] }>('/api/appointments')
      .then((res) => setAppointments(res.items))
      .catch(() => {});
    apiRequest<OperatorAnalytics>('/api/analytics/operator')
      .then((res) => setAnalytics(res))
      .catch(() => {});
    if (doctor) {
      apiRequest<{ slots: TimeSlot[] }>(`/api/slots/${doctor.id}`)
        .then((res) => setSlots(res.slots))
        .catch(() => {});
    }
  }, [doctor]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  // Real-time sync when patients book/cancel or admin updates specialists
  useLiveSync(['appointments', 'slots', 'doctors', 'payments', 'prescriptions'], () => {
    loadPortalData();
    onDoctorsRefresh();
  });

  const handleStatusUpdate = async (
    aptId: string,
    status: 'Upcoming' | 'In Consultation' | 'Completed' | 'Cancelled'
  ) => {
    try {
      await apiRequest(`/api/appointments/${aptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Appointment marked as ${status}.`, 'success');
      loadPortalData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDownloadNote = (apt: EnrichedAppointment) => {
    const lines = [
      'MEDINOVA CONSULTATION SUMMARY',
      `Doctor: ${user.name || doctor.name} (${doctor.bmdcReg})`,
      `Specialty: ${doctor.specialty} · ${doctor.hospital}`,
      `Patient: ${apt.patientName || 'Patient'}`,
      `Token: ${apt.tokenNumber}`,
      `Date & Time: ${apt.date} · ${apt.time} (${apt.mode})`,
      `Status: ${apt.status}`,
      `Reason / Symptoms: ${apt.reason}`,
      `Fee: BDT ${apt.fee.toLocaleString()}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consultation-${apt.tokenNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Consultation note downloaded.', 'info');
  };

  const startEditSlot = (slot: TimeSlot) => {
    setEditingSlotId(slot.id);
    setSlotDay(slot.day);
    setSlotDate(slot.date);
    setSlotTime(slot.time);
    setSlotMode(slot.mode);
    setSlotFee(String(doctor?.fee ?? 1000));
    setActiveTab('slots');
  };

  const resetSlotForm = () => {
    setEditingSlotId(null);
    setSlotDay('Mon');
    setSlotDate('21 Dec 2026');
    setSlotTime('5:30 PM');
    setSlotMode('Online Video');
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor) return;
    setSavingSlot(true);
    try {
      if (editingSlotId) {
        const res = await apiRequest<{ slots: TimeSlot[] }>(
          `/api/slots/${doctor.id}/${editingSlotId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              day: slotDay.trim() || 'Day',
              date: slotDate.trim(),
              time: slotTime.trim(),
              mode: slotMode,
              fee: Number(slotFee) || doctor.fee,
            }),
          }
        );
        setSlots(res.slots);
        showToast(`Updated slot ${slotDate} · ${slotTime}.`, 'success');
      } else {
        const res = await apiRequest<{ slots: TimeSlot[] }>('/api/slots', {
          method: 'POST',
          body: JSON.stringify({
            day: slotDay.trim() || 'Day',
            date: slotDate.trim(),
            time: slotTime.trim(),
            mode: slotMode,
            fee: Number(slotFee) || doctor.fee,
          }),
        });
        setSlots(res.slots);
        showToast(`Added slot ${slotDate} · ${slotTime}.`, 'success');
      }
      resetSlotForm();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Slot collision detected.', 'error');
    } finally {
      setSavingSlot(false);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (!doctor) return;
    try {
      const res = await apiRequest<{ slots: TimeSlot[] }>(`/api/slots/${doctor.id}/${slotId}`, {
        method: 'DELETE',
      });
      setSlots(res.slots);
      onDoctorsRefresh();
      showToast('Slot removed and synced across portals.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove slot.', 'error');
    }
  };

  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notePatient) return;
    try {
      await apiRequest('/api/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          patientId: notePatient.patientId,
          appointmentId: notePatient.id,
          patientName: notePatient.patientName || 'Patient',
          diagnosis: rxDiagnosis.trim() || 'Consultation Follow-up',
          advice: rxAdvice.trim(),
        }),
      });
      showToast(`Digital prescription sent for ${notePatient.patientName || 'patient'}.`, 'success');
      setNotePatient(null);
      setRxDiagnosis('');
      setRxAdvice('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save prescription.', 'error');
    }
  };

  if (!doctor) return null;

  const docAnalytics = analytics?.perDoctor[0];
  const monthlyEntries = Object.entries(docAnalytics?.monthlyVolume ?? { 'Dec 2026': appointments.length });
  const maxVolume = Math.max(1, ...monthlyEntries.map(([, v]) => v));

  return (
    <div className="bg-[#f4f8fc] dark:bg-[#08111f] min-h-[calc(100vh-72px)] py-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dbe7f4] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-5">
            <div className="flex items-center gap-3">
              <DoctorAvatar src={doctor.avatar} name={user.name || doctor.name} size="md" />
              <div className="min-w-0">
                <p className="font-display text-[15px] font-bold text-[#0b1f3a] dark:text-white truncate">
                  {user.name || doctor.name}
                </p>
                <p className="text-xs text-[#0d9488] font-semibold truncate">
                  BMDC {user.bmdcReg || doctor.bmdcReg}
                </p>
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

            <div className="rounded-xl bg-[#eefaf7] dark:bg-[#10292d] border border-[#c6eee4] dark:border-teal-800/60 p-3 text-xs text-[#0f766e] dark:text-[#5eead4] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Real-time slot &amp; queue sync active</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-9 space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#0b1f3a] via-[#124d8c] to-[#0d7377] text-white rounded-2xl p-6 card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-teal-200">
                Specialist Workspace · {doctor.specialty}
              </p>
              <h1 className="font-display text-[24px] font-extrabold">
                {user.name || doctor.name}
              </h1>
              <p className="text-sm text-blue-100">
                {doctor.hospital}, {doctor.city} · Fee ৳{doctor.fee.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('slots')}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              + Manage Slots
            </button>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Queue Bookings',
                value: String(appointments.filter((a) => a.status !== 'Cancelled').length),
                icon: Users,
                accent: 'text-[#124d8c] dark:text-[#60a5fa]',
              },
              {
                label: 'Total Revenue',
                value: `৳${(analytics?.totals.totalRevenue ?? 0).toLocaleString()}`,
                icon: DollarSign,
                accent: 'text-[#0d9488] dark:text-[#2dd4bf]',
              },
              {
                label: 'Open Slots',
                value: String(slots.filter((s) => s.available).length),
                icon: Clock,
                accent: 'text-[#0284c7] dark:text-sky-400',
              },
              {
                label: 'Average Rating',
                value: (analytics?.totals.avgRating ?? doctor.rating).toFixed(1),
                icon: BarChart3,
                accent: 'text-amber-600 dark:text-amber-400',
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-4 card-surface"
                >
                  <div className="flex items-center justify-between text-xs text-[#586d8a] dark:text-slate-400">
                    <span>{kpi.label}</span>
                    <Icon className="w-4 h-4 text-[#0d9488]" />
                  </div>
                  <p className={`font-display text-2xl font-extrabold tabular-nums mt-1 ${kpi.accent}`}>
                    {kpi.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Overview / Queue */}
          {(activeTab === 'overview' || activeTab === 'queue') && (
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  My Patients Queue
                </h2>
                <span className="text-xs font-semibold text-[#0d9488]">
                  {appointments.length} total records
                </span>
              </div>

              {appointments.length === 0 ? (
                <p className="text-sm text-[#586d8a] dark:text-slate-400 py-8 text-center">
                  No appointments in your queue yet. New bookings from patients appear here immediately.
                </p>
              ) : (
                <div className="space-y-3">
                  {appointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="rounded-xl border border-[#e3edf7] dark:border-slate-700 bg-[#fafdff] dark:bg-[#0b1629] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-[#124d8c] dark:text-[#60a5fa] tabular-nums">
                            {apt.tokenNumber}
                          </span>
                          <span className="font-bold text-[15px] text-[#0b1f3a] dark:text-white">
                            {apt.patientName || 'Patient'}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              apt.status === 'Completed'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                                : apt.status === 'In Consultation'
                                ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200'
                                : apt.status === 'Cancelled'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                            }`}
                          >
                            {apt.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#556b88] dark:text-slate-400">
                          {apt.date} · {apt.time} · {apt.mode} · Symptom: {apt.reason}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {apt.mode === 'Online Video' && apt.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => onStartVideoForQueue(apt.patientName || 'Patient')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#124d8c] hover:bg-[#0d3b6e] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Video Call
                          </button>
                        )}
                        {apt.status === 'Upcoming' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(apt.id, 'In Consultation')}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Start
                          </button>
                        )}
                        {(apt.status === 'Upcoming' || apt.status === 'In Consultation') && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(apt.id, 'Completed')}
                            className="px-3 py-1.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold cursor-pointer"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotePatient(apt)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#d6e4f4] dark:border-slate-700 text-xs font-semibold text-[#0b1f3a] dark:text-slate-200 cursor-pointer"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          Rx
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadNote(apt)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#d6e4f4] dark:border-slate-700 text-xs font-semibold text-[#556b88] dark:text-slate-300 cursor-pointer"
                          title="Download Consultation Note"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Schedule & Slots (Create / Edit / Delete with Collision Protection) */}
          {(activeTab === 'overview' || activeTab === 'slots') && (
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  {editingSlotId ? 'Edit Consultation Slot' : 'Manage Schedule & Slots'}
                </h2>
                {editingSlotId && (
                  <button
                    type="button"
                    onClick={resetSlotForm}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveSlot} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                <input
                  value={slotDay}
                  onChange={(e) => setSlotDay(e.target.value)}
                  placeholder="Day (e.g. Mon)"
                  className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                />
                <input
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  placeholder="21 Dec 2026"
                  required
                  className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                />
                <input
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                  placeholder="5:30 PM"
                  required
                  className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                />
                <select
                  value={slotMode}
                  onChange={(e) => setSlotMode(e.target.value as ConsultationMode)}
                  className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                >
                  <option value="Online Video">Online Video</option>
                  <option value="In-Person">In-Person</option>
                </select>
                <input
                  type="number"
                  min={100}
                  value={slotFee}
                  onChange={(e) => setSlotFee(e.target.value)}
                  placeholder="Fee BDT"
                  className="px-3 py-2 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-xs"
                />
                <button
                  type="submit"
                  disabled={savingSlot}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {savingSlot ? 'Saving...' : editingSlotId ? 'Save Edit' : 'Add Slot'}
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="rounded-xl border border-[#e3edf7] dark:border-slate-700 bg-[#fafdff] dark:bg-[#0b1629] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#0b1f3a] dark:text-white truncate">
                        {slot.day}, {slot.date} · {slot.time}
                      </p>
                      <p className="text-[#556b88] dark:text-slate-400">{slot.mode}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditSlot(slot)}
                        className="p-1.5 rounded-lg text-[#124d8c] dark:text-[#60a5fa] hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        aria-label="Edit slot"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        aria-label="Delete slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Analytics & Earnings */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  Monthly Appointment Volume
                </h2>
                <div className="space-y-3">
                  {monthlyEntries.map(([month, count]) => (
                    <div key={month} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#0b1f3a] dark:text-white">{month}</span>
                        <span className="text-[#0d9488] font-bold tabular-nums">{count} visits</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eaf1f9] dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#124d8c] to-[#0d9488]"
                          style={{ width: `${Math.max(10, Math.round((count / maxVolume) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
                  Consultation Mode Split
                </h2>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl bg-[#eef5fc] dark:bg-[#1a2b46] p-4">
                    <p className="font-display text-2xl font-extrabold text-[#124d8c] dark:text-[#60a5fa] tabular-nums">
                      {analytics?.totals.onlineCount ?? 0}
                    </p>
                    <p className="text-xs text-[#556b88] dark:text-slate-300 mt-1">Online Video</p>
                  </div>
                  <div className="rounded-xl bg-[#eefaf7] dark:bg-[#10292d] p-4">
                    <p className="font-display text-2xl font-extrabold text-[#0d9488] dark:text-[#2dd4bf] tabular-nums">
                      {analytics?.totals.inPersonCount ?? 0}
                    </p>
                    <p className="text-xs text-[#556b88] dark:text-slate-300 mt-1">In-Person Chamber</p>
                  </div>
                </div>
                <p className="text-xs text-[#647b99] dark:text-slate-400">
                  Aggregation stages: {analytics?.pipeline?.join(' → ') || '$match → $group → $project'}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Digital Rx Modal */}
      {notePatient && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePrescription}
            className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#0b1f3a] dark:text-white">
              Issue Digital Prescription · {notePatient.patientName || 'Patient'}
            </h3>
            <input
              required
              value={rxDiagnosis}
              onChange={(e) => setRxDiagnosis(e.target.value)}
              placeholder="Diagnosis / Primary Note"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-sm"
            />
            <textarea
              required
              rows={3}
              value={rxAdvice}
              onChange={(e) => setRxAdvice(e.target.value)}
              placeholder="Medications, dosage instructions & follow-up advice..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#f7fafd] dark:bg-[#0b1629] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNotePatient(null)}
                className="px-4 py-2 rounded-xl border border-[#dce7f4] text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#124d8c] text-white text-sm font-semibold cursor-pointer"
              >
                Save Rx
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
