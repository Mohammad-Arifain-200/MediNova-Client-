import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { CITIES } from '../data/mockData';
import { apiRequest, AuthUser, EnrichedAppointment } from '../lib/api';
import { useLiveSync } from '../lib/liveSync';
import { ConsultationMode, Department, Doctor, TimeSlot } from '../types/telehealth';
import { useToast } from './ToastProvider';
import {
  ALL_TIME_FILTER,
  AnalyticsCalendar,
  AnalyticsFilter,
  localDate,
  money,
  NavEntry,
  PaymentBars,
  safeDateLabel,
  StatusDonut,
  toIsoDateKey,
  WorkspaceShell,
  WsAction,
  WsBadge,
  wsButton,
  WsChartCard,
  WsIcon,
  wsInput,
  WsModal,
  WsModalForm,
  wsPanel,
  WsPerson,
  wsPrimary,
  WsRow,
  WsTable,
} from './WorkspaceKit';

interface DoctorPortalViewProps {
  user: AuthUser;
  doctors: Doctor[];
  onStartVideoForQueue: (patientName: string) => void;
  onDoctorsRefresh: () => void;
  onUserUpdated: (updated: AuthUser) => void;
  onGoHome: () => void;
  onSignOut: () => void;
}

const DESCRIPTIONS: Record<string, string> = {
  'Schedule & Slots': 'Create and manage your consultation availability.',
  'My Patients Queue': 'Review scheduled consultations, join video calls, and issue prescriptions.',
  'Credentials & Docs': 'Review and update your specialist profile and verification details.',
};

function mapBookingChartStatus(status: EnrichedAppointment['status']): string {
  if (status === 'Upcoming' || status === 'In Consultation') return 'Confirmed';
  if (status === 'Completed') return 'Completed';
  if (status === 'Cancelled' || status === 'Missed') return 'Cancelled';
  return 'Pending';
}

function formatSlotDateForApi(isoDate: string): { date: string; day: string } {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { date: isoDate, day: 'Day' };
  }
  const day = parsed.toLocaleDateString('en-US', { weekday: 'short' });
  const date = parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return { date, day };
}

export function DoctorPortalView({
  user,
  doctors,
  onStartVideoForQueue,
  onDoctorsRefresh,
  onUserUpdated,
  onGoHome,
  onSignOut,
}: DoctorPortalViewProps) {
  const { showToast } = useToast();
  const doctor = (doctors.find((d) => d.id === user.doctorId) ?? null) as
    | (Doctor & { verified?: boolean; suspended?: boolean })
    | null;

  const [view, setView] = useState('Analytics & Earnings');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AnalyticsFilter>(ALL_TIME_FILTER);
  const [modal, setModal] = useState<WsModal | null>(null);

  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>(doctor?.slots ?? []);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [savingCredentials, setSavingCredentials] = useState(false);

  const loadPortalData = useCallback(() => {
    apiRequest<{ items: EnrichedAppointment[] }>('/api/appointments')
      .then((res) => setAppointments(res.items))
      .catch(() => {});
    apiRequest<{ items: Department[] }>('/api/departments')
      .then((res) => setDepartments(res.items))
      .catch(() => {});
    if (doctor?.id) {
      apiRequest<{ slots: TimeSlot[] }>(`/api/slots/${encodeURIComponent(doctor.id)}`)
        .then((res) => setSlots(res.slots))
        .catch(() => {});
    }
  }, [doctor?.id]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  useLiveSync(['appointments', 'slots', 'doctors', 'departments', 'payments', 'prescriptions'], () => {
    loadPortalData();
    onDoctorsRefresh();
  });

  const navItems: NavEntry[] = [
    ['Dashboard', 'Analytics & Earnings', 'chart'],
    ['Specialist management', 'Schedule & Slots', 'calendar'],
    [
      'Specialist management',
      'My Patients Queue',
      'users',
      appointments.filter((a) => a.status === 'Upcoming' || a.status === 'In Consultation').length,
    ],
    ['Specialist management', 'Credentials & Docs', 'shield'],
  ];

  const bookingsWithDate = useMemo(
    () =>
      appointments.map((apt) => ({
        ...apt,
        isoDate: toIsoDateKey(apt.date, apt.createdAt),
        payLabel: apt.paymentStatus ?? 'Unpaid',
        chartStatus: mapBookingChartStatus(apt.status),
      })),
    [appointments]
  );

  const activeDay = 'day' in filter ? filter.day : undefined;
  const range = 'period' in filter ? filter.period : undefined;
  const startDate = localDate(range === 'Last 7 days' ? -6 : -29);
  const todayIso = localDate(0);

  const chartData = useMemo(() => {
    const filtered = activeDay
      ? bookingsWithDate.filter((b) => b.isoDate === activeDay)
      : range === 'All time'
      ? bookingsWithDate
      : bookingsWithDate.filter((b) => b.isoDate >= startDate && b.isoDate <= todayIso);
    return [...filtered].sort((a, b) =>
      `${b.isoDate}${b.time}`.localeCompare(`${a.isoDate}${a.time}`)
    );
  }, [activeDay, bookingsWithDate, range, startDate, todayIso]);

  const oldestRecord = chartData[chartData.length - 1];
  const revenue = chartData.reduce(
    (sum, b) => sum + (b.payLabel === 'Paid' ? Number(b.fee || 0) : 0),
    0
  );
  const paidCount = chartData.filter((b) => b.payLabel === 'Paid').length;
  const unpaidCount = chartData.length - paidCount;

  const analytics = view === 'Analytics & Earnings';
  const doctorStatusLabel = doctor
    ? doctor.suspended
      ? 'Suspended'
      : doctor.verified === false
      ? 'Pending'
      : 'Verified'
    : 'Pending';

  const get = (data: FormData, key: string) => String(data.get(key) ?? '').trim();
  const actions = (...children: ReactNode[]) => (
    <div className="flex items-center justify-end gap-1">{children}</div>
  );
  const go = (next: string) => {
    setView(next);
    setQuery('');
  };
  const matchesQuery = (row: WsRow) =>
    row.search.toLowerCase().includes(query.trim().toLowerCase());

  // --- Mutations ---
  function handleDownloadNote(apt: EnrichedAppointment) {
    const lines = [
      'MEDINOVA CONSULTATION SUMMARY',
      `Doctor: ${user.name || doctor?.name || 'Specialist'} (${user.bmdcReg || doctor?.bmdcReg || ''})`,
      `Specialty: ${doctor?.specialty || user.specialty || ''} · ${doctor?.hospital || user.hospital || ''}`,
      `Patient: ${apt.patientName || 'Patient'}`,
      `Token: ${apt.tokenNumber}`,
      `Date & Time: ${apt.date} · ${apt.time} (${apt.mode})`,
      `Status: ${apt.status}`,
      `Reason / Symptoms: ${apt.reason}`,
      `Notes: ${apt.notes || '—'}`,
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
  }

  function openEditSlotModal(item?: TimeSlot) {
    if (!doctor) {
      showToast('Your specialist profile is pending admin verification.', 'info');
      return;
    }
    const existingIso = item ? toIsoDateKey(item.date) : localDate(0);
    setModal({
      title: item ? 'Edit Consultation Slot' : 'Add Consultation Slot',
      description: 'Set the date, time, mode, and consultation fee.',
      action: item ? 'Update slot' : 'Add slot',
      fields: [
        { key: 'date', label: 'Date', type: 'date', value: existingIso },
        {
          key: 'time',
          label: 'Time (e.g. 5:30 PM)',
          value: item?.time ?? '5:30 PM',
          placeholder: '5:30 PM',
        },
        {
          key: 'mode',
          label: 'Consultation mode',
          value: item?.mode ?? 'Online Video',
          options: [
            { label: 'Online', value: 'Online Video' },
            { label: 'In person', value: 'In-Person' },
          ],
        },
        {
          key: 'fee',
          label: 'Fee (BDT)',
          type: 'number',
          value: String(doctor.fee ?? 1000),
        },
      ],
      save: async (data) => {
        const rawDate = get(data, 'date');
        const time = get(data, 'time');
        if (!rawDate || !time) return 'Enter both a date and a consultation time.';
        const { date, day } = formatSlotDateForApi(rawDate);
        const mode: ConsultationMode =
          get(data, 'mode') === 'In-Person' ? 'In-Person' : 'Online Video';
        const fee = Number(get(data, 'fee')) || doctor.fee;

        if (item) {
          const res = await apiRequest<{ slots: TimeSlot[] }>(
            `/api/slots/${encodeURIComponent(doctor.id)}/${encodeURIComponent(item.id)}`,
            {
              method: 'PATCH',
              body: JSON.stringify({ day, date, time, mode, fee }),
            }
          );
          setSlots(res.slots);
          showToast(`Updated slot ${date} · ${time}.`, 'success');
        } else {
          const res = await apiRequest<{ slots: TimeSlot[] }>('/api/slots', {
            method: 'POST',
            body: JSON.stringify({ day, date, time, mode, fee }),
          });
          setSlots(res.slots);
          showToast(`Added slot ${date} · ${time}.`, 'success');
        }
        onDoctorsRefresh();
      },
    });
  }

  function openDeleteSlotModal(item: TimeSlot) {
    if (!doctor) return;
    setModal({
      title: 'Delete consultation slot?',
      description: `${item.date} at ${item.time} will be removed.`,
      action: 'Delete',
      danger: true,
      save: async () => {
        const res = await apiRequest<{ slots: TimeSlot[] }>(
          `/api/slots/${encodeURIComponent(doctor.id)}/${encodeURIComponent(item.id)}`,
          { method: 'DELETE' }
        );
        setSlots(res.slots);
        onDoctorsRefresh();
        showToast('Consultation slot removed.', 'info');
      },
    });
  }

  function openEditBookingModal(apt: (typeof bookingsWithDate)[number]) {
    setModal({
      title: 'Consultation notes',
      description: `${apt.patientName || 'Patient'} · ${safeDateLabel(apt.isoDate)} at ${apt.time}`,
      fields: [
        {
          key: 'status',
          label: 'Booking status',
          value: apt.status,
          options: ['Upcoming', 'In Consultation', 'Completed', 'Cancelled', 'Missed'],
        },
        {
          key: 'notes',
          label: 'Visit notes (optional)',
          value: apt.notes ?? '',
          type: 'textarea',
          optional: true,
        },
      ],
      save: async (data) => {
        await apiRequest(`/api/appointments/${encodeURIComponent(apt.id)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: get(data, 'status'),
            notes: get(data, 'notes'),
          }),
        });
        showToast('Consultation updated.', 'success');
        loadPortalData();
      },
    });
  }

  function openPrescriptionModal(apt: EnrichedAppointment) {
    setModal({
      title: `Digital Prescription — ${apt.patientName || 'Patient'}`,
      description: `${apt.date} · ${apt.time} · Token ${apt.tokenNumber}`,
      action: 'Send Prescription',
      fields: [
        {
          key: 'diagnosis',
          label: 'Diagnosis / Primary note',
          placeholder: 'e.g. Mild hypertension follow-up',
        },
        {
          key: 'advice',
          label: 'Medications, dosage & advice',
          type: 'textarea',
          placeholder: 'Enter medications, dosage instructions, and follow-up advice...',
        },
      ],
      save: async (data) => {
        const diagnosis = get(data, 'diagnosis');
        const advice = get(data, 'advice');
        if (!diagnosis || !advice) return 'Enter diagnosis and prescription advice.';
        await apiRequest('/api/prescriptions', {
          method: 'POST',
          body: JSON.stringify({
            patientId: apt.patientId,
            appointmentId: apt.id,
            patientName: apt.patientName || 'Patient',
            diagnosis,
            advice,
          }),
        });
        showToast(`Digital prescription sent for ${apt.patientName || 'patient'}.`, 'success');
      },
    });
  }

  async function handleSaveCredentials(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const departmentId = get(data, 'departmentId');
    setSavingCredentials(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          departmentId: departmentId || undefined,
          hospital: get(data, 'clinic'),
          city: get(data, 'city'),
          fee: Number(get(data, 'fee')) || undefined,
          experienceYears: Number(get(data, 'experience')),
          bio: get(data, 'bio'),
        }),
      });
      onUserUpdated(res.user);
      onDoctorsRefresh();
      showToast('Profile & credentials updated and synced live.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save credentials.', 'error');
    } finally {
      setSavingCredentials(false);
    }
  }

  // --- Tables ---
  const bookingColumns = ['Patient', 'Specialist', 'Schedule & mode', 'Payment', 'Status', 'Actions'];
  const buildBookingRows = (
    items: typeof bookingsWithDate,
    queue = false,
    showFee = false
  ): WsRow[] =>
    items.map((b, i) => ({
      id: b.id,
      search: `${b.tokenNumber} ${b.patientName ?? ''} ${b.reason} ${b.notes ?? ''} ${b.date} ${b.status} ${b.payLabel}`,
      cells: [
        <WsPerson
          key="p"
          name={b.patientName || 'Patient'}
          detail={b.tokenNumber || b.id}
          color={i}
        />,
        queue ? (
          <div key="n" className="max-w-xs">
            <div className="line-clamp-1 text-ink">{b.notes || b.reason || 'No notes yet'}</div>
            {b.notes && b.reason && (
              <div className="line-clamp-1 text-xs text-muted">Symptom: {b.reason}</div>
            )}
          </div>
        ) : (
          <span key="d">{b.doctorName}</span>
        ),
        <div key="s">
          <strong className="text-ink">{safeDateLabel(b.isoDate)}</strong>
          <div className="mt-0.5 text-xs text-muted">
            {b.time} · {b.mode === 'Online Video' ? 'Online' : 'In person'}
          </div>
        </div>,
        ...(showFee
          ? [
              <strong key="f" className="text-brand tabular-nums">
                {money(b.fee)}
              </strong>,
            ]
          : []),
        <WsBadge key="pay">{b.payLabel}</WsBadge>,
        <WsBadge key="st">{b.status}</WsBadge>,
        actions(
          queue && b.mode === 'Online Video' && b.status !== 'Cancelled' ? (
            <button
              key="vid"
              type="button"
              onClick={() => onStartVideoForQueue(b.patientName || 'Patient')}
              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-2.5 text-xs font-bold text-white transition-colors hover:bg-[#066468]"
            >
              <WsIcon name="video" size={14} />
              <span>Join</span>
            </button>
          ) : null,
          queue ? (
            <WsAction
              key="rx"
              icon="file"
              label={`Issue prescription for ${b.patientName || 'patient'}`}
              onClick={() => openPrescriptionModal(b)}
            />
          ) : null,
          queue ? (
            <WsAction
              key="dl"
              icon="download"
              label={`Download note for ${b.patientName || 'patient'}`}
              onClick={() => handleDownloadNote(b)}
            />
          ) : null,
          <WsAction
            key="edit"
            icon="edit"
            label={`Update ${b.patientName || 'patient'}'s consultation`}
            onClick={() => openEditBookingModal(b)}
          />
        ),
      ],
    }));

  let table: { columns: string[]; rows: WsRow[] } | undefined;

  if (view === 'My Patients Queue') {
    table = {
      columns: ['Patient', 'Visit notes', ...bookingColumns.slice(2)],
      rows: buildBookingRows(bookingsWithDate, true),
    };
  }

  if (view === 'Schedule & Slots') {
    table = {
      columns: ['Date', 'Time', 'Mode', 'Fee', 'Status', 'Actions'],
      rows: slots.map((s) => ({
        id: s.id,
        search: `${s.day} ${s.date} ${s.time} ${s.mode} ${s.available ? 'Available' : 'Booked'}`,
        cells: [
          <strong key="d" className="text-ink">
            {s.day}, {s.date}
          </strong>,
          s.time,
          <WsBadge key="m">{s.mode === 'Online Video' ? 'Online' : 'In person'}</WsBadge>,
          <strong key="f" className="text-brand tabular-nums">
            {money(doctor?.fee ?? 0)}
          </strong>,
          <WsBadge key="st">{s.available ? 'Available' : 'Booked'}</WsBadge>,
          !s.available ? (
            <div key="res" className="text-right text-sm text-muted">
              Reserved
            </div>
          ) : (
            actions(
              <WsAction
                key="edit"
                icon="edit"
                label={`Edit slot ${s.date} at ${s.time}`}
                onClick={() => openEditSlotModal(s)}
              />,
              <WsAction
                key="del"
                icon="trash"
                label={`Delete slot ${s.date} at ${s.time}`}
                danger
                onClick={() => openDeleteSlotModal(s)}
              />
            )
          ),
        ],
      })),
    };
  }

  // --- Analytics metrics & charts ---
  const metrics = [
    {
      title: 'Consultation Earnings',
      value: money(revenue),
      note: 'From paid consultations',
      icon: 'wallet',
      color: 'bg-[#dbf2e9] text-[#136851]',
      tag: 'Paid',
    },
    {
      title: 'Total Bookings',
      value: chartData.length,
      note: activeDay ? 'Consultations on this date' : 'Consultations in this period',
      icon: 'calendar',
      color: 'bg-[#e5effe] text-[#215bae]',
      tag: 'Visits',
    },
    activeDay
      ? {
          title: 'Paid Bookings',
          value: paidCount,
          note: 'Bookings with payment received',
          icon: 'check',
          color: 'bg-[#eee6fb] text-[#623c9e]',
          tag: 'Paid',
        }
      : {
          title: 'Available Slots',
          value: slots.filter((s) => s.available).length,
          note: 'Open for consultation',
          icon: 'users',
          color: 'bg-[#eee6fb] text-[#623c9e]',
          tag: 'Open',
        },
    {
      title: 'Completed Visits',
      value: chartData.filter((b) => b.chartStatus === 'Completed').length,
      note: 'Consultations completed',
      icon: 'shield',
      color: 'bg-[#fff0df] text-[#8a4c18]',
      tag: 'Completed',
    },
  ];

  const donutEntries = [
    {
      label: 'Confirmed',
      color: '#3378c9',
      count: chartData.filter((b) => b.chartStatus === 'Confirmed').length,
    },
    {
      label: 'Completed',
      color: '#159e7c',
      count: chartData.filter((b) => b.chartStatus === 'Completed').length,
    },
    {
      label: 'Pending',
      color: '#e8a32c',
      count: chartData.filter((b) => b.chartStatus === 'Pending').length,
    },
    {
      label: 'Cancelled',
      color: '#d85b68',
      count: chartData.filter((b) => b.chartStatus === 'Cancelled').length,
    },
  ];

  const topSpecialties = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of chartData) {
      const name = b.specialty || doctor?.specialty || user.specialty || 'Specialist';
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [chartData, doctor?.specialty, user.specialty]);

  const bookingHistory = (
    <section
      aria-label={activeDay ? 'Daily booking details' : 'Booking history'}
      className={activeDay ? 'mt-5' : undefined}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold text-ink">
            {activeDay ? 'Daily Booking Details' : 'Booking History'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {activeDay
              ? `${safeDateLabel(activeDay, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })} · ${chartData.length} ${chartData.length === 1 ? 'booking' : 'bookings'}`
              : oldestRecord
              ? `${safeDateLabel(oldestRecord.isoDate)} – ${safeDateLabel(
                  chartData[0].isoDate
                )} · ${chartData.length} ${chartData.length === 1 ? 'record' : 'records'}`
              : 'No records in the selected period.'}
          </p>
        </div>
        {!activeDay && (
          <button type="button" className={wsButton} onClick={() => go('My Patients Queue')}>
            Patient queue <WsIcon name="arrow" size={16} />
          </button>
        )}
      </div>
      {activeDay && !chartData.length ? (
        <div className={`${wsPanel} p-6 text-sm text-muted`}>
          No bookings or earnings recorded for this date.
        </div>
      ) : (
        <WsTable
          key={`doctor:${activeDay ?? range}`}
          columns={[...bookingColumns.slice(0, 3), 'Fee', ...bookingColumns.slice(3)]}
          rows={buildBookingRows(chartData, false, true)}
        />
      )}
    </section>
  );

  const sortedDepartments = [...departments].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <WorkspaceShell
      roleLabel="Doctor"
      navItems={navItems}
      activeView={view}
      onSelectView={go}
      profileName={user.name || doctor?.name || 'Specialist'}
      profileDetail={doctor?.specialty || user.specialty || 'Medical Specialist'}
      onGoHome={onGoHome}
      onSignOut={onSignOut}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[.13em] text-brand uppercase">
            <span className="size-2 rounded-full bg-[#159e87]" />
            Specialist workspace
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-[clamp(1.65rem,3vw,2.15rem)] leading-tight font-extrabold tracking-[-.035em] text-ink">
              {view === 'Credentials & Docs'
                ? 'Specialist Credentials & Verification'
                : view === 'Schedule & Slots'
                ? 'Schedule & Time Slots'
                : view}
            </h1>
            {(view === 'Schedule & Slots' || !doctor) && (
              <WsBadge>{doctorStatusLabel}</WsBadge>
            )}
          </div>
          <p className="mt-2 text-sm text-muted">
            {analytics
              ? 'Track your consultation activity and earnings.'
              : DESCRIPTIONS[view] ?? ''}
          </p>
        </div>

        {analytics ? (
          <AnalyticsCalendar
            filter={filter}
            dates={bookingsWithDate.map((b) => b.isoDate)}
            onChange={setFilter}
          />
        ) : (
          table && (
            <div className="flex max-w-full flex-wrap items-center gap-2">
              <label className="relative flex w-[225px] max-w-full items-center">
                <span className="pointer-events-none absolute left-3 text-muted">
                  <WsIcon name="search" size={16} />
                </span>
                <input
                  type="search"
                  aria-label={`Search ${view}`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${view === 'Schedule & Slots' ? 'date or mode' : 'records'}…`}
                  className={`${wsInput} pl-9`}
                />
              </label>
              {view === 'Schedule & Slots' && (
                <button type="button" className={wsPrimary} onClick={() => openEditSlotModal()}>
                  <WsIcon name="plus" size={17} /> Add Slot
                </button>
              )}
            </div>
          )
        )}
      </div>

      {!doctor && (
        <div className={`${wsPanel} mb-5 border-[#f2d6a2] bg-[#fffaf0] p-4 text-sm text-[#835116]`}>
          Your doctor registration is awaiting Admin approval. Once approved in{' '}
          <strong>Doctor Verification</strong>, your patient queue and consultation slots will sync
          here automatically.
        </div>
      )}

      {analytics && (
        <>
          <section
            aria-label="Key metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {metrics.map((metric) => (
              <article key={metric.title} className={`${wsPanel} p-4 lg:p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`grid size-10 place-items-center rounded-lg ${metric.color}`}>
                    <WsIcon name={metric.icon} size={20} />
                  </span>
                  <WsBadge>{metric.tag}</WsBadge>
                </div>
                <h2 className="mt-3 text-sm font-bold text-muted">{metric.title}</h2>
                <div className="mt-1 font-heading text-[29px] leading-tight font-extrabold tracking-tight text-ink tabular-nums">
                  {metric.value}
                </div>
                <p className="mt-2 text-sm text-muted">{metric.note}</p>
              </article>
            ))}
          </section>

          {activeDay && bookingHistory}

          <div className="my-5 grid gap-4 lg:grid-cols-2">
            <WsChartCard title="Booking Status" description="Consultations by booking status">
              <StatusDonut total={chartData.length} entries={donutEntries} />
            </WsChartCard>
            <WsChartCard title="Payment Status" description="Paid and unpaid consultation bookings">
              <PaymentBars paid={paidCount} unpaid={unpaidCount} />
            </WsChartCard>
          </div>

          <div className="mb-5 grid gap-4 lg:grid-cols-2">
            <WsChartCard
              title="Revenue & Bookings"
              description="Paid revenue and consultation volume for the selected period"
            >
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[
                  ['Paid revenue', money(revenue)],
                  ['Total bookings', chartData.length],
                ].map(([title, value]) => (
                  <div key={String(title)} className="rounded-lg bg-canvas p-4">
                    <p className="text-sm text-muted">{title}</p>
                    <strong className="mt-1 block font-heading text-xl text-ink tabular-nums">
                      {value}
                    </strong>
                  </div>
                ))}
              </div>
            </WsChartCard>

            <WsChartCard
              title="Consultations by Specialty"
              description="Leading specialties by booking volume"
            >
              <ul className="mt-4 space-y-3">
                {topSpecialties.map((s) => (
                  <li key={s.name} className="text-sm">
                    <div className="mb-1 flex justify-between gap-2">
                      <span className="text-ink">{s.name}</span>
                      <strong className="text-ink tabular-nums">{s.count}</strong>
                    </div>
                    <div className="h-2 rounded bg-canvas">
                      <div
                        className="h-full rounded bg-brand"
                        style={{
                          width: `${chartData.length ? (s.count / chartData.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              {!chartData.length && (
                <p className="mt-4 text-sm text-muted">No consultations in this period.</p>
              )}
            </WsChartCard>
          </div>

          {!activeDay && bookingHistory}
        </>
      )}

      {table && (
        <WsTable
          key={`${view}:${query}`}
          columns={table.columns}
          rows={table.rows.filter(matchesQuery)}
          emptyMessage={
            view === 'My Patients Queue'
              ? 'No appointments in your queue yet. New bookings appear here immediately.'
              : 'No matching records.'
          }
        />
      )}

      {view === 'Credentials & Docs' && (
        <section className={`${wsPanel} max-w-3xl p-5 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <WsPerson
              name={user.name || doctor?.name || 'Specialist'}
              detail={doctor?.specialty || user.specialty || 'Medical Specialist'}
            />
            <WsBadge>{doctorStatusLabel}</WsBadge>
          </div>
          <form
            key={doctor?.id ?? user.id}
            className="mt-6 grid gap-4 sm:grid-cols-2"
            onSubmit={handleSaveCredentials}
          >
            <label className="text-sm font-bold text-ink">
              Department
              <select
                name="departmentId"
                className={`${wsInput} mt-1.5 font-normal`}
                defaultValue={doctor?.departmentId ?? ''}
                required
              >
                <option value="" disabled>
                  Select a department
                </option>
                {sortedDepartments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                    {dept.status === 'Inactive' ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-bold text-ink">
              BMDC registration number
              <input
                name="registration"
                className={`${wsInput} mt-1.5 font-normal read-only:bg-canvas`}
                type="text"
                defaultValue={doctor?.bmdcReg || user.bmdcReg || ''}
                readOnly
              />
            </label>

            <label className="text-sm font-bold text-ink">
              Clinic affiliation
              <input
                name="clinic"
                className={`${wsInput} mt-1.5 font-normal`}
                type="text"
                defaultValue={doctor?.hospital || user.hospital || ''}
                required
              />
            </label>

            <label className="text-sm font-bold text-ink">
              Location / city
              <select
                name="city"
                className={`${wsInput} mt-1.5 font-normal`}
                defaultValue={doctor?.city || user.city || 'Dhaka'}
                required
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-bold text-ink">
              Consultation fee (BDT)
              <input
                name="fee"
                className={`${wsInput} mt-1.5 font-normal`}
                type="number"
                min={100}
                defaultValue={doctor?.fee ?? 1000}
                required
              />
            </label>

            <label className="text-sm font-bold text-ink">
              Experience (years)
              <input
                name="experience"
                className={`${wsInput} mt-1.5 font-normal`}
                type="number"
                min={0}
                defaultValue={doctor?.experienceYears ?? 0}
                required
              />
            </label>

            <label className="text-sm font-bold text-ink sm:col-span-2">
              Clinical biography
              <textarea
                name="bio"
                className={`${wsInput} mt-1.5 py-2 font-normal`}
                rows={4}
                defaultValue={doctor?.about || user.bio || ''}
                required
              />
            </label>

            <div className="sm:col-span-2">
              <button type="submit" disabled={savingCredentials} className={wsPrimary}>
                {savingCredentials ? 'Saving...' : 'Save Credentials & Profile'}
              </button>
            </div>
          </form>
        </section>
      )}

      {modal && <WsModalForm modal={modal} close={() => setModal(null)} />}
    </WorkspaceShell>
  );
}
