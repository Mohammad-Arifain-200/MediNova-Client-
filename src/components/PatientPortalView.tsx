import { useEffect, useState } from 'react';
import {
  Activity,
  Bookmark,
  Calendar,
  Clock,
  CreditCard,
  Download,
  FileText,
  FlaskConical,
  HeartPulse,
  LayoutDashboard,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  TrendingDown,
  TrendingUp,
  Upload,
  User,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { CITIES, PATIENT_VITALS } from '../data/mockData';
import {
  apiRequest,
  AuthUser,
  EnrichedAppointment,
  LabReportsResponse,
  PaymentRecord,
  PrescriptionsResponse,
  VitalAnalysisResponse,
  VitalReading,
} from '../lib/api';
import { formatCountdown } from '../lib/healthAssistant';
import { downloadReceiptInvoice } from '../lib/invoice';
import { useLiveSync } from '../lib/liveSync';
import { AppRoute, Doctor, LabReport, Prescription } from '../types/telehealth';
import { AppointmentReceiptCard } from './AppointmentReceiptCard';
import { DoctorAvatar } from './DoctorAvatar';
import { useToast } from './ToastProvider';

interface PatientPortalViewProps {
  user: AuthUser;
  doctors: Doctor[];
  appointments: EnrichedAppointment[];
  savedDoctorIds: string[];
  onCancelAppointment: (appointmentId: string) => void;
  onJoinVideo: (appointment: EnrichedAppointment) => void;
  onBookDoctor: (doctor: Doctor) => void;
  onPayAppointment?: (appointment: EnrichedAppointment) => void;
  onRefreshAppointments?: () => void;
  onToggleSave: (doctorId: string) => void;
  onUserUpdated: (user: AuthUser) => void;
  onNavigate: (route: AppRoute) => void;
}

type PatientTab =
  | 'overview'
  | 'appointments'
  | 'payments'
  | 'prescriptions'
  | 'labs'
  | 'saved'
  | 'profile';

const SIDEBAR_ITEMS: { id: PatientTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
  { id: 'prescriptions', label: 'Prescriptions', icon: FileText },
  { id: 'labs', label: 'Lab Reports', icon: FlaskConical },
  { id: 'saved', label: 'Saved Doctors', icon: Bookmark },
  { id: 'profile', label: 'My Profile', icon: User },
];

export function PatientPortalView({
  user,
  doctors,
  appointments,
  savedDoctorIds,
  onCancelAppointment,
  onJoinVideo,
  onBookDoctor,
  onPayAppointment,
  onRefreshAppointments,
  onToggleSave,
  onUserUpdated,
  onNavigate,
}: PatientPortalViewProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<PatientTab>('overview');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [selectedRxId, setSelectedRxId] = useState('');
  const [receiptAppointment, setReceiptAppointment] = useState<EnrichedAppointment | null>(null);
  const [refundingId, setRefundingId] = useState<string | null>(null);

  // Vitals tracker + AI trend analysis state
  const [vitalHistory, setVitalHistory] = useState<VitalReading[]>([]);
  const [vitalAnalysis, setVitalAnalysis] = useState<VitalAnalysisResponse | null>(null);
  const [showVitalsForm, setShowVitalsForm] = useState(false);
  const [systolic, setSystolic] = useState('120');
  const [diastolic, setDiastolic] = useState('80');
  const [heartRate, setHeartRate] = useState('74');
  const [fastingGlucose, setFastingGlucose] = useState('5.4');
  const [heightCm, setHeightCm] = useState('168');
  const [weightKg, setWeightKg] = useState('68');
  const [savingVitals, setSavingVitals] = useState(false);

  const [, setTick] = useState(0);

  // 60% Missed-visit refund claim modal state
  const [refundTarget, setRefundTarget] = useState<EnrichedAppointment | null>(null);
  const [refundMethod, setRefundMethod] = useState<'bKash' | 'Nagad' | 'Rocket' | 'Bank Card' | 'Stripe'>('bKash');
  const [refundAccount, setRefundAccount] = useState<string>(user.phone || '');
  const [refundNote, setRefundNote] = useState<string>('');

  // Profile form
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [city, setCity] = useState(user.city || 'Dhaka');
  const [bloodGroup, setBloodGroup] = useState(user.bloodGroup || 'O+');
  const [allergies, setAllergies] = useState(user.allergies || 'None reported');
  const [bio, setBio] = useState(user.bio || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const loadPatientRecords = () => {
    apiRequest<{ items: PaymentRecord[] }>('/api/payments')
      .then((res) => setPayments(res.items))
      .catch(() => {});
    apiRequest<PrescriptionsResponse>('/api/prescriptions')
      .then((res) => {
        setPrescriptions(res.items);
        if (res.items[0]) setSelectedRxId((prev) => prev || res.items[0].id);
      })
      .catch(() => {});
    apiRequest<LabReportsResponse>('/api/lab-reports')
      .then((res) => setLabReports(res.items))
      .catch(() => {});
    apiRequest<{ items: VitalReading[]; analysis: VitalAnalysisResponse | null }>('/api/vitals')
      .then((res) => {
        setVitalHistory(res.items);
        setVitalAnalysis(res.analysis);
        if (res.items[0]) {
          setSystolic(String(res.items[0].systolic));
          setDiastolic(String(res.items[0].diastolic));
          setHeartRate(String(res.items[0].heartRate));
          setFastingGlucose(String(res.items[0].fastingGlucose));
          setHeightCm(String(res.items[0].heightCm));
          setWeightKg(String(res.items[0].weightKg));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPatientRecords();
  }, [appointments.length]);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('stripe_payment');
    const sessionId = params.get('session_id');
    if (!status) return;

    const cleanUrl = () => {
      window.history.replaceState({}, '', window.location.pathname);
    };

    if (status === 'cancelled') {
      showToast('Stripe checkout was cancelled.', 'info');
      cleanUrl();
      return;
    }

    if (status === 'success' && sessionId) {
      apiRequest<{ paid: boolean; payment: PaymentRecord }>('/api/payments/stripe/verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      })
        .then((res) => {
          if (res.paid) {
            showToast(`Stripe payment verified (${res.payment.txnId})!`, 'success');
          } else {
            showToast('Stripe payment is still pending confirmation.', 'warning');
          }
          loadPatientRecords();
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Unable to verify Stripe payment.', 'error');
        })
        .finally(cleanUrl);
    }
  }, []);

  useLiveSync(
    ['payments', 'prescriptions', 'appointments', 'vitals', 'doctors', 'slots', 'users'],
    () => {
      loadPatientRecords();
    }
  );

  const upcoming = appointments.filter((a) => a.status === 'Upcoming');
  const savedDoctors = doctors.filter((d) => savedDoctorIds.includes(d.id));
  const selectedRx = prescriptions.find((rx) => rx.id === selectedRxId) ?? prescriptions[0];
  const liveBmiPreview =
    Number(heightCm) > 80 && Number(weightKg) > 10
      ? (Number(weightKg) / Math.pow(Number(heightCm) / 100, 2)).toFixed(1)
      : '—';

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVitals(true);
    try {
      const analysis = await apiRequest<VitalAnalysisResponse>('/api/vitals', {
        method: 'POST',
        body: JSON.stringify({
          systolic: Number(systolic),
          diastolic: Number(diastolic),
          heartRate: Number(heartRate),
          fastingGlucose: Number(fastingGlucose),
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
        }),
      });
      setVitalAnalysis(analysis);
      setVitalHistory((prev) => [analysis.reading, ...prev]);
      setShowVitalsForm(false);
      showToast(
        analysis.overall === 'improving'
          ? 'Vitals saved! Your readings are improving.'
          : analysis.overall === 'needs-attention'
          ? 'Vitals saved. Review the health alert notes below.'
          : 'Vitals saved. Your metrics look stable.',
        analysis.overall === 'needs-attention' ? 'warning' : 'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save vitals.', 'error');
    } finally {
      setSavingVitals(false);
    }
  };

  const openRefundClaimModal = (apt: EnrichedAppointment) => {
    setRefundTarget(apt);
    setRefundMethod('bKash');
    setRefundAccount(user.phone || phone || '');
    setRefundNote('');
  };

  const handleSubmitRefundClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    if (!refundAccount.trim()) {
      showToast(`Enter your ${refundMethod} account / number to receive the 60% refund.`, 'warning');
      return;
    }
    setRefundingId(refundTarget.id);
    try {
      const res = await apiRequest<{
        appointment: EnrichedAppointment;
        refundAmount: number;
      }>(`/api/appointments/${encodeURIComponent(refundTarget.id)}/miss-refund`, {
        method: 'POST',
        body: JSON.stringify({
          refundMethod,
          refundAccount: refundAccount.trim(),
          reason: refundNote.trim() || undefined,
        }),
      });
      setRefundTarget(null);
      loadPatientRecords();
      onRefreshAppointments?.();
      setReceiptAppointment(res.appointment);
      showToast(
        `60% refund claim submitted (৳${res.refundAmount.toLocaleString()} → ${refundMethod}).`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not submit missed-visit refund claim.',
        'error'
      );
    } finally {
      setRefundingId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          phone,
          city,
          bloodGroup,
          allergies,
          bio,
          avatar,
        }),
      });
      onUserUpdated(res.user);
      showToast('Profile saved successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP).', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image must be smaller than 4 MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      showToast('Unable to read the selected image file.', 'error');
    };
    reader.onload = async () => {
      const imageBase64 = typeof reader.result === 'string' ? reader.result : '';
      if (!imageBase64) return;
      setUploadingAvatar(true);
      try {
        const res = await apiRequest<{ url: string }>('/api/upload/avatar', {
          method: 'POST',
          body: JSON.stringify({ imageBase64 }),
        });
        setAvatar(res.url);
        showToast('Photo uploaded via ImgBB. Save profile to apply.', 'success');
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Avatar upload failed. You can paste a public image URL instead.',
          'error',
        );
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-[#f5f8ff] dark:bg-[#0b1220] min-h-[calc(100vh-72px)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 card-surface space-y-4">
            <div className="flex items-center gap-3">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#dce7f4]"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-[#edf4ff] dark:bg-[#1b2944] text-[#1b52a4] dark:text-[#60a5fa] font-display font-bold flex items-center justify-center shrink-0">
                  {user.name
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display text-[15px] font-bold text-[#0f213d] dark:text-white truncate">
                  {user.name}
                </p>
                <p className="text-xs text-[#586d8a] dark:text-slate-400">
                  Patient Portal · Verified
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

            <div className="pt-3 border-t border-[#ebf1f9] dark:border-slate-800">
              <button
                type="button"
                onClick={() => onNavigate('specialists')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] text-white text-sm font-semibold transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Book New Slot
              </button>
            </div>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1b52a4] dark:text-[#60a5fa]">
                Patient Care Workspace
              </p>
              <h1 className="font-display text-[26px] font-extrabold text-[#0f213d] dark:text-white tracking-[-0.02em] mt-0.5">
                Welcome back, {user.name.split(' ')[0]}
              </h1>
              <p className="text-sm text-[#586d8a] dark:text-slate-400 mt-1">
                You have <span className="font-semibold text-[#0f213d] dark:text-white tabular-nums">{upcoming.length}</span> upcoming {upcoming.length === 1 ? 'consultation' : 'consultations'} scheduled.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="px-4 py-2.5 rounded-xl border border-[#dce6f4] dark:border-slate-700 text-sm font-semibold text-[#0f213d] dark:text-slate-200 hover:border-[#0d9488] cursor-pointer"
              >
                AI Symptom Guide
              </button>
              {upcoming[0]?.mode === 'Online Video' && (
                <button
                  type="button"
                  onClick={() => onJoinVideo(upcoming[0])}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-semibold cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  Join Next Call
                </button>
              )}
            </div>
          </div>

          {activeTab === 'overview' && (
            <>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[17px] font-bold text-[#0f213d] dark:text-white">
                      Daily Health Vitals &amp; AI Trend
                    </h2>
                    <p className="text-xs text-[#586d8a] dark:text-slate-400">
                      Update BP, heart rate, fasting glucose, and BMI to see if your health is improving or needs attention.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVitalsForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {showVitalsForm ? 'Close Form' : 'Update Vitals'}
                  </button>
                </div>

                {showVitalsForm && (
                  <form
                    onSubmit={handleSaveVitals}
                    className="bg-white dark:bg-[#111b2e] border border-[#cde6e3] dark:border-teal-800/70 rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end card-surface"
                  >
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#334b6b] dark:text-slate-300">
                        BP Systolic
                      </label>
                      <input
                        type="number"
                        required
                        min={60}
                        max={260}
                        value={systolic}
                        onChange={(e) => setSystolic(e.target.value)}
                        className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 text-sm text-[#0b1f3a] dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#334b6b] dark:text-slate-300">
                        BP Diastolic
                      </label>
                      <input
                        type="number"
                        required
                        min={35}
                        max={160}
                        value={diastolic}
                        onChange={(e) => setDiastolic(e.target.value)}
                        className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 text-sm text-[#0b1f3a] dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#334b6b] dark:text-slate-300">
                        Heart Rate (bpm)
                      </label>
                      <input
                        type="number"
                        required
                        min={30}
                        max={220}
                        value={heartRate}
                        onChange={(e) => setHeartRate(e.target.value)}
                        className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 text-sm text-[#0b1f3a] dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#334b6b] dark:text-slate-300">
                        Glucose (mmol/L)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        min={1.5}
                        max={35}
                        value={fastingGlucose}
                        onChange={(e) => setFastingGlucose(e.target.value)}
                        className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 text-sm text-[#0b1f3a] dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#334b6b] dark:text-slate-300">
                        Height (cm)
                      </label>
                      <input
                        type="number"
                        required
                        min={80}
                        max={240}
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 text-sm text-[#0b1f3a] dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#334b6b] dark:text-slate-300">
                        Weight (kg) · BMI {liveBmiPreview}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        min={10}
                        max={300}
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 text-sm text-[#0b1f3a] dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex items-center justify-end gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={savingVitals}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingVitals ? 'Analyzing...' : 'Save & Analyze Vitals'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {vitalAnalysis
                    ? vitalAnalysis.metrics.map((metric) => (
                        <div
                          key={metric.key}
                          className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-4 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs text-[#586d8a] dark:text-slate-400 flex items-center gap-1">
                              <HeartPulse className="w-3.5 h-3.5 text-[#1b52a4] dark:text-[#60a5fa]" />
                              {metric.label}
                            </p>
                            {metric.trend === 'improving' ? (
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                            ) : metric.trend === 'worsening' ? (
                              <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                            ) : null}
                          </div>
                          <p className="font-display text-[22px] font-extrabold text-[#0f213d] dark:text-white tabular-nums">
                            {metric.value}{' '}
                            <span className="text-xs font-medium text-[#647a98]">{metric.unit}</span>
                          </p>
                          <p
                            className={`text-[11px] font-bold ${
                              metric.status === 'Normal'
                                ? 'text-[#0d9488] dark:text-teal-400'
                                : metric.status === 'Watch'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {metric.status} · {metric.trend === 'improving' ? 'Improving' : metric.trend === 'worsening' ? 'Worsening' : 'Stable'}
                          </p>
                        </div>
                      ))
                    : PATIENT_VITALS.map((vital) => (
                        <div
                          key={vital.id}
                          className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-4"
                        >
                          <p className="text-xs text-[#586d8a] dark:text-slate-400 flex items-center gap-1.5">
                            <HeartPulse className="w-3.5 h-3.5 text-[#1b52a4] dark:text-[#60a5fa]" />
                            {vital.label}
                          </p>
                          <p className="font-display text-[22px] font-extrabold text-[#0f213d] dark:text-white tabular-nums mt-2">
                            {vital.value}{' '}
                            <span className="text-xs font-medium text-[#647a98]">{vital.unit}</span>
                          </p>
                          <p className="text-[11.5px] text-[#0d9488] dark:text-teal-400 font-medium mt-1">
                            {vital.status} · {vital.recordedAt}
                          </p>
                        </div>
                      ))}
                </div>

                {vitalAnalysis && (
                  <div
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      vitalAnalysis.overall === 'needs-attention'
                        ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70'
                        : vitalAnalysis.overall === 'improving'
                        ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-[#eef6fd] dark:bg-[#102136] border-[#cfe2f5] dark:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#0b1f3a] dark:text-white inline-flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-[#0d9488]" />
                        AI Health Trend Analysis ({vitalHistory.length} logged)
                      </p>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          vitalAnalysis.overall === 'needs-attention'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-200'
                            : vitalAnalysis.overall === 'improving'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                            : 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-200'
                        }`}
                      >
                        {vitalAnalysis.overall === 'needs-attention'
                          ? 'Needs Attention · সতর্কতা প্রয়োজন'
                          : vitalAnalysis.overall === 'improving'
                          ? 'Improving · ভালোর দিকে যাচ্ছে'
                          : 'Stable · স্থিতিশীল'}
                      </span>
                    </div>
                    <p className="text-xs text-[#28405c] dark:text-slate-200">{vitalAnalysis.summaryEn}</p>
                    <p className="text-xs text-[#385370] dark:text-slate-300">{vitalAnalysis.summaryBn}</p>
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[18px] font-bold text-[#0f213d] dark:text-white">
                    Upcoming Consultations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('appointments')}
                    className="text-xs font-semibold text-[#1b52a4] dark:text-[#60a5fa] hover:underline cursor-pointer"
                  >
                    View All ({appointments.length})
                  </button>
                </div>

                {upcoming.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-sm text-[#586d8a] dark:text-slate-400">
                      No upcoming consultations right now.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('specialists')}
                      className="px-4 py-2 rounded-xl bg-[#1b52a4] text-white text-sm font-semibold cursor-pointer"
                    >
                      Find a Specialist
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#ebf1f9] dark:divide-slate-800">
                    {upcoming.map((apt) => {
                      const deadline =
                        apt.paymentStatus === 'Unpaid' && apt.bookedViaAi
                          ? formatCountdown(apt.paymentDeadlineAt)
                          : null;
                      return (
                        <div
                          key={apt.id}
                          className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <DoctorAvatar src={apt.doctorAvatar} name={apt.doctorName} size="md" />
                            <div className="min-w-0 space-y-1">
                              <p className="font-display text-[16px] font-bold text-[#0f213d] dark:text-white truncate">
                                {apt.doctorName}
                              </p>
                              <p className="text-xs text-[#1b52a4] dark:text-[#60a5fa] font-semibold">
                                {apt.specialty} · Token {apt.tokenNumber}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#586d8a] dark:text-slate-400">
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {apt.date}
                                </span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3.5 h-3.5" />
                                  {apt.time}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  {apt.mode === 'Online Video' ? (
                                    <Video className="w-3.5 h-3.5 text-[#0d9488]" />
                                  ) : (
                                    <MapPin className="w-3.5 h-3.5" />
                                  )}
                                  {apt.mode}
                                </span>
                                {deadline && (
                                  <span className="font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                    AI booking · Pay in {deadline.label}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {apt.paymentStatus === 'Unpaid' && onPayAppointment && (
                              <button
                                type="button"
                                onClick={() => onPayAppointment(apt)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold cursor-pointer"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                Pay Now
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setReceiptAppointment(apt)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#dce6f4] dark:border-slate-700 text-xs font-semibold text-[#124d8c] dark:text-[#60a5fa] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Receipt
                            </button>
                            {apt.mode === 'Online Video' && (
                              <button
                                type="button"
                                onClick={() => onJoinVideo(apt)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1b52a4] hover:bg-[#174389] text-white text-xs font-semibold cursor-pointer"
                              >
                                <Video className="w-3.5 h-3.5" />
                                Join Call
                              </button>
                            )}
                            {apt.paymentStatus === 'Paid' && (
                              <button
                                type="button"
                                disabled={refundingId === apt.id}
                                onClick={() => openRefundClaimModal(apt)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-xs font-semibold text-amber-800 dark:text-amber-300 cursor-pointer disabled:opacity-60"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Claim 60% Refund
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onCancelAppointment(apt.id)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#dce6f4] dark:border-slate-700 text-xs font-semibold text-[#556b88] dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              {apt.paymentStatus === 'Paid' && apt.mode === 'In-Person'
                                ? 'Cancel & Refund'
                                : 'Cancel'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'appointments' && (
            <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl overflow-hidden card-surface">
              <div className="p-5 border-b border-[#eaf0f8] dark:border-slate-800">
                <h2 className="font-display text-[18px] font-bold text-[#0f213d] dark:text-white">
                  Appointment History &amp; Upcoming
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f5f8fe] dark:bg-[#0e1729] text-xs uppercase text-[#556b88] dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Specialist</th>
                      <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                      <th className="px-5 py-3 font-semibold">Fee</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf1f9] dark:divide-slate-800">
                    {appointments.map((apt) => {
                      const deadline =
                        apt.status === 'Upcoming' && apt.paymentStatus === 'Unpaid' && apt.bookedViaAi
                          ? formatCountdown(apt.paymentDeadlineAt)
                          : null;
                      return (
                        <tr key={apt.id}>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <DoctorAvatar src={apt.doctorAvatar} name={apt.doctorName} size="sm" />
                              <div>
                                <p className="font-semibold text-[#0f213d] dark:text-white">
                                  {apt.doctorName}
                                </p>
                                <p className="text-xs text-[#586d8a] dark:text-slate-400">
                                  {apt.specialty} · {apt.tokenNumber}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 tabular-nums text-[#334663] dark:text-slate-300">
                            {apt.date}
                            <div className="text-xs text-[#647a98]">{apt.time} · {apt.mode}</div>
                          </td>
                          <td className="px-5 py-4 font-semibold tabular-nums text-[#0f213d] dark:text-white">
                            ৳{apt.fee.toLocaleString()}
                            <div
                              className={`text-[11px] font-bold ${
                                apt.paymentStatus === 'Paid'
                                  ? 'text-[#0d9488]'
                                  : apt.paymentStatus === 'Refunded' || apt.paymentStatus === 'Partial Refund'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600'
                              }`}
                            >
                              {apt.paymentStatus === 'Partial Refund'
                                ? `60% Refunded${apt.refundAmount ? ` (৳${apt.refundAmount.toLocaleString()})` : ''}`
                                : apt.paymentStatus === 'Refunded'
                                ? 'Refunded'
                                : apt.paymentStatus === 'Paid'
                                ? 'Paid'
                                : 'Unpaid'}
                              {deadline ? ` · AI 2h (${deadline.label})` : ''}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`text-xs font-semibold ${
                                apt.status === 'Upcoming'
                                  ? 'text-[#1b52a4] dark:text-[#60a5fa]'
                                  : apt.status === 'Completed'
                                  ? 'text-[#0d9488] dark:text-teal-400'
                                  : apt.status === 'Missed'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {apt.status}
                            </span>
                            {apt.autoCancelledReason && (
                              <div className="text-[10.5px] text-rose-500 mt-0.5 max-w-[190px]">
                                {apt.autoCancelledReason}
                              </div>
                            )}
                            {apt.refundReason && (
                              <div className="text-[10.5px] text-emerald-600 dark:text-emerald-400 mt-0.5 max-w-[190px]">
                                {apt.refundReason}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                            {apt.status === 'Upcoming' && apt.paymentStatus === 'Unpaid' && onPayAppointment && (
                              <button
                                type="button"
                                onClick={() => onPayAppointment(apt)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#0d9488] text-white text-xs font-bold cursor-pointer"
                              >
                                Pay Now
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setReceiptAppointment(apt)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#dce6f4] dark:border-slate-700 text-xs font-semibold text-[#124d8c] dark:text-[#60a5fa] cursor-pointer"
                            >
                              Receipt
                            </button>
                            {apt.status === 'Upcoming' && apt.paymentStatus === 'Paid' && (
                              <button
                                type="button"
                                disabled={refundingId === apt.id}
                                onClick={() => openRefundClaimModal(apt)}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                Refund (60%)
                              </button>
                            )}
                            {apt.status === 'Upcoming' && (
                              <button
                                type="button"
                                onClick={() => onCancelAppointment(apt.id)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                {apt.paymentStatus === 'Paid' && apt.mode === 'In-Person'
                                  ? 'Cancel & Refund'
                                  : 'Cancel'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl overflow-hidden card-surface">
              <div className="p-5 border-b border-[#eaf0f8] dark:border-slate-800">
                <h2 className="font-display text-[18px] font-bold text-[#0f213d] dark:text-white">
                  Payment History &amp; Receipts
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f5f8fe] dark:bg-[#0e1729] text-xs uppercase text-[#556b88] dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Txn ID</th>
                      <th className="px-5 py-3 font-semibold">Doctor</th>
                      <th className="px-5 py-3 font-semibold">Gateway</th>
                      <th className="px-5 py-3 font-semibold">Amount</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf1f9] dark:divide-slate-800">
                    {payments.map((pay) => {
                      const matchedApt = appointments.find((a) => a.id === pay.appointmentId);
                      return (
                        <tr key={pay.id}>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#124d8c] dark:text-[#60a5fa]">
                            {pay.txnId}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-[#0f213d] dark:text-white">
                            {pay.doctorName}
                          </td>
                          <td className="px-5 py-3.5 text-[#334663] dark:text-slate-300">
                            {pay.method}
                          </td>
                          <td className="px-5 py-3.5 font-bold tabular-nums text-[#0f213d] dark:text-white">
                            ৳{pay.amount.toLocaleString()}
                            {pay.refundAmount ? (
                              <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                -৳{pay.refundAmount.toLocaleString()} refunded
                              </div>
                            ) : null}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                                pay.status === 'Paid'
                                  ? 'bg-[#e6f7ef] text-[#0d9488] dark:bg-emerald-950/50 dark:text-teal-300'
                                  : pay.status === 'Refunded' || pay.status === 'Partial Refund'
                                  ? 'bg-[#e6f7ef] text-[#15803d] dark:bg-emerald-950/50 dark:text-emerald-300'
                                  : pay.status === 'Pending'
                                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                                  : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300'
                              }`}
                            >
                              {pay.status === 'Partial Refund' ? '60% Refunded' : pay.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                            {matchedApt && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setReceiptAppointment(matchedApt)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#dce6f4] dark:border-slate-700 text-xs font-semibold text-[#124d8c] dark:text-[#60a5fa] cursor-pointer"
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadReceiptInvoice(matchedApt, pay, user.name)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#dce6f4] dark:border-slate-700 text-xs font-semibold text-[#124d8c] dark:text-[#60a5fa] cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  Download
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'prescriptions' && (
            <div className="space-y-5">
              {selectedRx && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-5 space-y-3">
                    {prescriptions.map((rx) => (
                      <button
                        key={rx.id}
                        type="button"
                        onClick={() => setSelectedRxId(rx.id)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          selectedRxId === rx.id
                            ? 'bg-[#eff5ff] dark:bg-[#1b2944] border-[#1b52a4]'
                            : 'bg-white dark:bg-[#111b2e] border-[#e0eaf6] dark:border-slate-800'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#1b52a4] dark:text-[#60a5fa] tabular-nums">
                          {rx.date} · {rx.specialty}
                        </p>
                        <p className="font-display text-[15px] font-bold text-[#0f213d] dark:text-white mt-1">
                          {rx.diagnosis}
                        </p>
                        <p className="text-xs text-[#586d8a] dark:text-slate-400 mt-0.5">
                          {rx.doctorName}
                        </p>
                      </button>
                    ))}
                  </div>
                  <div className="md:col-span-7 bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface space-y-5">
                    <div className="border-b border-[#eaf0f8] dark:border-slate-800 pb-4">
                      <p className="text-xs font-semibold text-[#1b52a4] dark:text-[#60a5fa]">
                        Digital Prescription · {selectedRx.id.toUpperCase()}
                      </p>
                      <h2 className="font-display text-[20px] font-bold text-[#0f213d] dark:text-white mt-1">
                        {selectedRx.diagnosis}
                      </h2>
                      <p className="text-xs text-[#586d8a] dark:text-slate-400 mt-0.5">
                        Prescribed by {selectedRx.doctorName} ({selectedRx.specialty}) on {selectedRx.date}
                      </p>
                    </div>
                    <div className="space-y-3">
                      {selectedRx.medications.map((med, i) => (
                        <div
                          key={`${med.name}-${i}`}
                          className="p-3.5 rounded-xl bg-[#f7faff] dark:bg-[#0e1729] border border-[#e7eef8] dark:border-slate-700/70 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[#0f213d] dark:text-white">
                              {med.name}
                            </span>
                            <span className="text-xs font-medium text-[#1b52a4] dark:text-[#60a5fa]">
                              {med.duration}
                            </span>
                          </div>
                          <p className="text-xs text-[#334663] dark:text-slate-300">{med.dosage}</p>
                          <p className="text-xs text-[#647a98] dark:text-slate-400">{med.note}</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl bg-[#f1f6fe] dark:bg-[#162238] p-4 text-sm text-[#334663] dark:text-slate-300">
                      <span className="font-semibold text-[#0f213d] dark:text-white">Doctor’s Advice: </span>
                      {selectedRx.advice}
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {activeTab === 'labs' && (
            <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface space-y-4">
              <h2 className="font-display text-[19px] font-bold text-[#0f213d] dark:text-white">
                Diagnostic &amp; Lab Reports
              </h2>
              <div className="divide-y divide-[#ebf1f9] dark:divide-slate-800">
                {labReports.map((lab) => (
                  <div key={lab.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-[15px] text-[#0f213d] dark:text-white">
                        {lab.title}
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          lab.status === 'Ready' ? 'text-[#0d9488]' : 'text-amber-600'
                        }`}
                      >
                        {lab.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#586d8a] dark:text-slate-400">
                      {lab.labName} · {lab.date} · Ordered by {lab.doctorName}
                    </p>
                    <p className="text-sm text-[#334663] dark:text-slate-300">{lab.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedDoctors.length === 0 ? (
                <div className="md:col-span-2 bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
                  <p className="text-sm text-[#586d8a] dark:text-slate-400">
                    You haven’t saved any specialists yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('specialists')}
                    className="px-4 py-2 rounded-xl bg-[#1b52a4] text-white text-sm font-semibold cursor-pointer"
                  >
                    Browse Specialists
                  </button>
                </div>
              ) : (
                savedDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <DoctorAvatar src={doc.avatar} name={doc.name} size="md" />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-[#0f213d] dark:text-white truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-[#586d8a] dark:text-slate-400 truncate">
                          {doc.specialty} · {doc.city}
                        </p>
                        <p className="text-xs font-bold text-[#1b52a4] dark:text-[#60a5fa] tabular-nums mt-0.5">
                          ৳{doc.fee.toLocaleString()} / visit
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onBookDoctor(doc)}
                        className="px-3 py-1.5 rounded-lg bg-[#1b52a4] text-white text-xs font-semibold cursor-pointer"
                      >
                        Book
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(doc.id)}
                        className="text-[11px] text-[#647a98] hover:text-rose-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface space-y-5"
            >
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-[#0d9488]" />
                <h2 className="font-display text-[19px] font-bold text-[#0f213d] dark:text-white">
                  My Profile &amp; Health Settings
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    Blood Group
                  </label>
                  <input
                    type="text"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    Profile Avatar Image URL
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={avatar}
                      onChange={(e) => setAvatar(e.target.value)}
                      placeholder="https://i.ibb.co/..."
                      className="flex-1 rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
                    />
                    <label
                      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-[#edf4ff] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:border-[#0284c7] transition-colors ${
                        uploadingAvatar ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingAvatar ? 'Uploading...' : 'Upload Photo (ImgBB)'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        disabled={uploadingAvatar}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    Known Allergies
                  </label>
                  <input
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                    Short Health Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Any chronic conditions or doctor preferences..."
                    className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 p-3 text-sm text-[#0b1f3a] dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* 60% Missed-Visit Refund Claim & How-to-Refund Modal */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071427]/60 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Claim 60% Missed-Visit Refund"
          onClick={() => setRefundTarget(null)}
        >
          <form
            onSubmit={handleSubmitRefundClaim}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-2xl my-auto"
          >
            <button
              type="button"
              onClick={() => setRefundTarget(null)}
              aria-label="Close refund claim"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-[#dce7f4] dark:border-slate-700 flex items-center justify-center text-[#556b88] hover:text-[#0b1f3a] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 pr-8">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0d9488]">
                Missed Visit Refund · How to Claim
              </p>
              <h3 className="font-display text-xl font-extrabold text-[#0b1f3a] dark:text-white">
                Claim 60% Refund
              </h3>
              <p className="text-xs text-[#586d8a] dark:text-slate-400">
                {refundTarget.doctorName} · Booking ID: <strong>{refundTarget.tokenNumber}</strong>
              </p>
            </div>

            <div className="rounded-xl bg-[#f1fbf7] dark:bg-[#0d2220] border border-[#c6eadc] dark:border-teal-800/60 p-3.5 text-xs space-y-1.5 text-[#174e47] dark:text-[#b2f5ea]">
              <p className="font-bold">How the 60% refund works:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Choose where you want to receive your refund below.</li>
                <li>Enter your mobile wallet number or card/account reference.</li>
                <li>Submit — your receipt updates immediately and payout is processed within 24–48 hours.</li>
              </ol>
            </div>

            <div className="rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-4 py-3 flex items-center justify-between text-sm">
              <div>
                <p className="text-[11px] text-[#586d8a] dark:text-slate-400">Consultation Fee Paid</p>
                <p className="font-bold text-[#0b1f3a] dark:text-white tabular-nums">
                  ৳{refundTarget.fee.toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#15803d] dark:text-emerald-400 font-semibold">
                  Your 60% Refund Amount
                </p>
                <p className="font-display text-xl font-extrabold text-[#15803d] dark:text-emerald-400 tabular-nums">
                  ৳{Math.round(refundTarget.fee * 0.6).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#0b1f3a] dark:text-white">
                1. Refund Payout Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['bKash', 'Nagad', 'Rocket', 'Bank Card', 'Stripe'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRefundMethod(m)}
                    className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      refundMethod === m
                        ? 'bg-[#0d9488] text-white border-[#0d9488]'
                        : 'bg-white dark:bg-[#0b1629] border-[#dce7f4] dark:border-slate-700 text-[#334b6b] dark:text-slate-200 hover:border-[#0d9488]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0b1f3a] dark:text-white">
                2. {refundMethod} Account / Mobile Number
              </label>
              <input
                type="text"
                required
                value={refundAccount}
                onChange={(e) => setRefundAccount(e.target.value)}
                placeholder={
                  refundMethod === 'bKash' || refundMethod === 'Nagad' || refundMethod === 'Rocket'
                    ? '017XXXXXXXX'
                    : 'Last 4 digits / email reference'
                }
                className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                3. Short Reason (Optional)
              </label>
              <input
                type="text"
                value={refundNote}
                onChange={(e) => setRefundNote(e.target.value)}
                placeholder="e.g., Missed scheduled slot due to travel"
                className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2 text-xs text-[#0b1f3a] dark:text-white"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-[#dce7f4] dark:border-slate-700 text-xs font-semibold text-[#556b88] dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={refundingId === refundTarget.id}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:brightness-105 disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {refundingId === refundTarget.id
                  ? 'Submitting Claim...'
                  : `Claim ৳${Math.round(refundTarget.fee * 0.6).toLocaleString()} Refund`}
              </button>
            </div>
          </form>
        </div>
      )}

      {receiptAppointment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071427]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Appointment Booking Receipt"
          onClick={() => setReceiptAppointment(null)}
        >
          <div className="relative w-full max-w-[420px]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setReceiptAppointment(null)}
              aria-label="Close receipt"
              className="absolute -top-3 -right-3 z-10 w-9 h-9 rounded-full bg-white dark:bg-[#112238] border border-[#dce6f4] dark:border-slate-700 text-[#334663] dark:text-slate-200 flex items-center justify-center shadow-md cursor-pointer hover:bg-[#f2f7fb]"
            >
              <X className="w-4 h-4" />
            </button>
            <AppointmentReceiptCard
              appointment={receiptAppointment}
              payment={payments.find((p) => p.appointmentId === receiptAppointment.id) ?? null}
              patientName={user.name}
            />
          </div>
        </div>
      )}
    </div>
  );
}
