import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AdminDoctorApplication, CITIES } from '../data/mockData';
import {
  apiRequest,
  AuthUser,
  EnrichedAppointment,
  PaymentRecord,
  SupportTicket,
} from '../lib/api';
import { useLiveSync } from '../lib/liveSync';
import { Department, Doctor } from '../types/telehealth';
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

interface AdminPortalViewProps {
  user: AuthUser;
  appointments: EnrichedAppointment[];
  onDoctorsRefresh: () => void;
  onGoHome: () => void;
  onSignOut: () => void;
}

type AdminDoctor = Doctor & { verified?: boolean; suspended?: boolean };

const DESCRIPTIONS: Record<string, string> = {
  'All Users': 'Review registered accounts and manage their workspace roles.',
  'Doctor Verification':
    'Inspect specialist credentials, approve pending applications, and manage account verification.',
  Departments: 'Organize medical specialties across the MediNova network.',
  'All Bookings': 'Track and update consultation bookings across all specialists.',
  'Transaction Audit': 'Review consultation fees, payment methods, and settlement statuses.',
  'Support Tickets': 'Respond to and resolve patient and specialist inquiries.',
};

function mapBookingChartStatus(status: EnrichedAppointment['status']): string {
  if (status === 'Upcoming' || status === 'In Consultation') return 'Confirmed';
  if (status === 'Completed') return 'Completed';
  if (status === 'Cancelled' || status === 'Missed') return 'Cancelled';
  return 'Pending';
}

function normalizePaymentLabel(raw?: string): 'Paid' | 'Unpaid' {
  return raw === 'Paid' ? 'Paid' : 'Unpaid';
}

export function AdminPortalView({
  user,
  appointments: propAppointments,
  onDoctorsRefresh,
  onGoHome,
  onSignOut,
}: AdminPortalViewProps) {
  const { showToast } = useToast();
  const [view, setView] = useState('Analytics');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AnalyticsFilter>(ALL_TIME_FILTER);
  const [modal, setModal] = useState<WsModal | null>(null);

  const [applications, setApplications] = useState<AdminDoctorApplication[]>([]);
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [allAppointments, setAllAppointments] = useState<EnrichedAppointment[]>(propAppointments);

  useEffect(() => {
    setAllAppointments(propAppointments);
  }, [propAppointments]);

  const loadAll = useCallback(() => {
    apiRequest<{ items: AdminDoctorApplication[] }>('/api/admin/applications')
      .then((r) => setApplications(r.items))
      .catch(() => {});
    apiRequest<{ items: AdminDoctor[] }>('/api/doctors?includeSuspended=true&limit=200')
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
    apiRequest<{ items: EnrichedAppointment[] }>('/api/appointments')
      .then((r) => setAllAppointments(r.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useLiveSync(['all'], () => {
    loadAll();
    onDoctorsRefresh();
  });

  const pendingApps = applications.filter((a) => a.status === 'Pending');
  const openTickets = tickets.filter((t) => t.status === 'Open');

  const navItems: NavEntry[] = [
    ['Dashboard', 'Analytics', 'grid'],
    ['User management', 'All Users', 'users'],
    ['User management', 'Doctor Verification', 'shield', pendingApps.length],
    ['Clinical & operations', 'Departments', 'building'],
    ['Clinical & operations', 'All Bookings', 'calendar'],
    ['Clinical & operations', 'Transaction Audit', 'wallet'],
    ['Clinical & operations', 'Support Tickets', 'message', openTickets.length],
  ];

  const bookingsWithDate = useMemo(
    () =>
      allAppointments.map((apt) => ({
        ...apt,
        isoDate: toIsoDateKey(apt.date, apt.createdAt),
        payLabel: apt.paymentStatus ?? 'Unpaid',
        chartStatus: mapBookingChartStatus(apt.status),
      })),
    [allAppointments]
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

  const analytics = view === 'Analytics';
  const get = (data: FormData, key: string) => String(data.get(key) ?? '').trim();
  const actions = (...children: ReactNode[]) => (
    <div className="flex items-center justify-end gap-1">{children}</div>
  );
  const details = (title: string, entries: [string, string][]) =>
    setModal({ title, details: entries });
  const go = (next: string) => {
    setView(next);
    setQuery('');
  };
  const matchesQuery = (row: WsRow) =>
    row.search.toLowerCase().includes(query.trim().toLowerCase());

  // --- Mutations ---
  async function handleApplicationDecision(id: string, status: 'Approved' | 'Rejected') {
    try {
      await apiRequest(`/api/admin/applications/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Application marked as ${status} and synced live.`, 'success');
      loadAll();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  }

  async function handleDoctorToggle(
    docId: string,
    patch: { verified?: boolean; suspended?: boolean }
  ) {
    try {
      await apiRequest(`/api/admin/doctors/${encodeURIComponent(docId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      showToast('Specialist status updated live.', 'success');
      loadAll();
      onDoctorsRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  }

  function openAddDoctorModal() {
    setModal({
      title: 'Add Verified Specialist',
      description: 'Publish a specialist across the MediNova directory and portals.',
      action: 'Add Specialist',
      fields: [
        { key: 'name', label: 'Full name', placeholder: 'Dr. Full Name' },
        {
          key: 'departmentId',
          label: 'Department',
          value: departments[0]?.id ?? 'cardiology',
          options: departments.map((d) => ({ label: d.name, value: d.id })),
        },
        { key: 'hospital', label: 'Clinic / Hospital', placeholder: 'MediNova Partner Clinic' },
        { key: 'city', label: 'City', value: 'Dhaka', options: [...CITIES] },
        { key: 'fee', label: 'Consultation fee (BDT)', type: 'number', value: '1200' },
        { key: 'bmdcReg', label: 'BMDC Registration no.', placeholder: 'A-71234', optional: true },
      ],
      save: async (data) => {
        const name = get(data, 'name');
        if (!name) return 'Enter the specialist name.';
        const departmentId = get(data, 'departmentId');
        const matched = departments.find((d) => d.id === departmentId);
        await apiRequest('/api/admin/doctors', {
          method: 'POST',
          body: JSON.stringify({
            name,
            departmentId,
            specialty: matched?.name || 'General Medicine',
            hospital: get(data, 'hospital') || 'MediNova Partner Clinic',
            city: get(data, 'city') || 'Dhaka',
            fee: Number(get(data, 'fee')) || 1200,
            bmdcReg: get(data, 'bmdcReg'),
          }),
        });
        showToast('New verified specialist published across all portals.', 'success');
        loadAll();
        onDoctorsRefresh();
      },
    });
  }

  function openDepartmentModal(item?: Department) {
    setModal({
      title: item ? 'Edit Medical Department' : 'Add Medical Department',
      description: 'Configure specialist department details.',
      action: item ? 'Save changes' : 'Create department',
      fields: [
        { key: 'name', label: 'Department name', value: item?.name },
        {
          key: 'description',
          label: 'Description',
          value: item?.description,
          type: 'textarea',
        },
        {
          key: 'feeRange',
          label: 'Fee range',
          value: item?.feeRange ?? '৳800 – ৳1,500',
          optional: true,
        },
        {
          key: 'status',
          label: 'Status',
          value: item?.status ?? 'Active',
          options: ['Active', 'Inactive'],
        },
      ],
      save: async (data) => {
        const name = get(data, 'name');
        const description = get(data, 'description');
        if (!name || !description) return 'Enter a department name and description.';
        if (item) {
          await apiRequest(`/api/admin/departments/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              name,
              description,
              feeRange: get(data, 'feeRange'),
              status: get(data, 'status'),
            }),
          });
          showToast('Department updated.', 'success');
        } else {
          await apiRequest('/api/admin/departments', {
            method: 'POST',
            body: JSON.stringify({
              name,
              description,
              feeRange: get(data, 'feeRange') || '৳800 – ৳1,500',
            }),
          });
          showToast('Department created.', 'success');
        }
        loadAll();
        onDoctorsRefresh();
      },
    });
  }

  function openDeleteDepartment(item: Department) {
    setModal({
      title: 'Delete department?',
      description: `${item.name} will be permanently removed from MediNova.`,
      action: 'Delete',
      danger: true,
      save: async () => {
        await apiRequest(`/api/admin/departments/${encodeURIComponent(item.id)}`, {
          method: 'DELETE',
        });
        showToast('Department deleted.', 'success');
        loadAll();
        onDoctorsRefresh();
      },
    });
  }

  function openEditBookingModal(apt: (typeof bookingsWithDate)[number]) {
    setModal({
      title: 'Update booking',
      description: `${apt.patientName || 'Patient'} · ${safeDateLabel(apt.isoDate)} at ${apt.time}`,
      fields: [
        {
          key: 'status',
          label: 'Booking status',
          value: apt.status,
          options: ['Upcoming', 'In Consultation', 'Completed', 'Cancelled', 'Missed'],
        },
        {
          key: 'paymentStatus',
          label: 'Payment status',
          value: apt.payLabel,
          options: ['Paid', 'Unpaid', 'Refunded', 'Partial Refund'],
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
            paymentStatus: get(data, 'paymentStatus'),
            notes: get(data, 'notes'),
          }),
        });
        showToast('Booking updated and synced live.', 'success');
        loadAll();
        onDoctorsRefresh();
      },
    });
  }

  function openEditUserRoleModal(u: AuthUser) {
    setModal({
      title: `Update User — ${u.name}`,
      description: u.email,
      fields: [
        {
          key: 'role',
          label: 'Role',
          value: u.role,
          options: [
            { label: 'Patient', value: 'patient' },
            { label: 'Doctor / Specialist', value: 'doctor' },
            { label: 'Admin', value: 'admin' },
          ],
        },
      ],
      save: async (data) => {
        await apiRequest(`/api/admin/users/${encodeURIComponent(u.id)}/role`, {
          method: 'PATCH',
          body: JSON.stringify({ role: get(data, 'role') }),
        });
        showToast('User role updated.', 'success');
        loadAll();
      },
    });
  }

  async function handleTicketToggle(t: SupportTicket) {
    const next = t.status === 'Open' ? 'Resolved' : 'Open';
    try {
      await apiRequest(`/api/admin/tickets/${encodeURIComponent(t.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      showToast(`Ticket marked ${next}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update ticket.', 'error');
    }
  }

  // --- Tables ---
  const bookingColumns = ['Patient', 'Specialist', 'Schedule & mode', 'Payment', 'Status', 'Actions'];
  const buildBookingRows = (
    items: typeof bookingsWithDate,
    showFee = false
  ): WsRow[] =>
    items.map((b, i) => ({
      id: b.id,
      search: `${b.tokenNumber} ${b.patientName ?? ''} ${b.doctorName} ${b.date} ${b.status} ${b.payLabel} ${b.notes ?? ''}`,
      cells: [
        <WsPerson
          key="p"
          name={b.patientName || 'Patient'}
          detail={b.tokenNumber || b.id}
          color={i}
        />,
        <span key="d" className="text-ink">
          {b.doctorName}
        </span>,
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
          <WsAction
            key="edit"
            icon="edit"
            label={`Update ${b.patientName || 'patient'}'s booking`}
            onClick={() => openEditBookingModal(b)}
          />
        ),
      ],
    }));

  let table: { columns: string[]; rows: WsRow[] } | undefined;

  if (view === 'All Users') {
    table = {
      columns: ['User', 'Email', 'Role', 'City', 'Actions'],
      rows: users.map((u, i) => ({
        id: u.id,
        search: `${u.name} ${u.email} ${u.role} ${u.city ?? ''}`,
        cells: [
          <WsPerson key="p" name={u.name} detail={u.id} color={i} />,
          <span key="e" className="text-muted">
            {u.email}
          </span>,
          <WsBadge key="r">
            {u.role === 'admin' ? 'Admin' : u.role === 'doctor' ? 'Verified' : 'Active'}
          </WsBadge>,
          <span key="c" className="text-ink">
            {u.city || 'Dhaka'}
          </span>,
          actions(
            <WsAction
              key="view"
              icon="eye"
              label={`View ${u.name}`}
              onClick={() =>
                details(u.name, [
                  ['Email', u.email],
                  ['Role', u.role],
                  ['City', u.city || 'Dhaka'],
                  ['Phone', u.phone || '—'],
                  ['BMDC Reg', u.bmdcReg || '—'],
                ])
              }
            />,
            <WsAction
              key="edit"
              icon="edit"
              label={`Edit ${u.name}`}
              onClick={() => openEditUserRoleModal(u)}
            />
          ),
        ],
      })),
    };
  }

  if (view === 'Doctor Verification') {
    table = {
      columns: ['Specialist', 'Department', 'Registration no.', 'Fee', 'Verification', 'Actions'],
      rows: doctors.map((item, i) => {
        const statusLabel = item.suspended
          ? 'Suspended'
          : item.verified === false
          ? 'Pending'
          : 'Verified';
        return {
          id: item.id,
          search: `${item.name} ${item.specialty} ${item.bmdcReg} ${item.city} ${statusLabel}`,
          cells: [
            <WsPerson key="p" name={item.name} detail={item.hospital} color={i} />,
            item.specialty,
            <span key="reg" className="font-mono text-xs text-muted">
              {item.bmdcReg || '—'}
            </span>,
            <strong key="fee" className="text-brand tabular-nums">
              {money(item.fee)}
            </strong>,
            <WsBadge key="st">{statusLabel}</WsBadge>,
            actions(
              <WsAction
                key="view"
                icon="eye"
                label={`View ${item.name}`}
                onClick={() =>
                  details(item.name, [
                    ['Department', item.specialty],
                    ['Hospital', item.hospital],
                    ['City', item.city],
                    ['Registration no.', item.bmdcReg || '—'],
                    ['Fee', money(item.fee)],
                    ['Status', statusLabel],
                  ])
                }
              />,
              <button
                key="toggle"
                type="button"
                className={wsButton}
                onClick={() =>
                  item.suspended
                    ? handleDoctorToggle(item.id, { suspended: false, verified: true })
                    : item.verified === false
                    ? handleDoctorToggle(item.id, { verified: true, suspended: false })
                    : handleDoctorToggle(item.id, { suspended: true })
                }
              >
                {item.suspended
                  ? 'Reactivate'
                  : item.verified === false
                  ? 'Verify'
                  : 'Suspend'}
              </button>
            ),
          ],
        };
      }),
    };
  }

  if (view === 'Departments') {
    table = {
      columns: ['Department name', 'Description', 'Specialists', 'Status', 'Actions'],
      rows: departments.map((item) => {
        const count = doctors.filter(
          (d) => d.departmentId === item.id || d.specialty === item.name
        ).length;
        return {
          id: item.id,
          search: `${item.name} ${item.description} ${item.status ?? 'Active'}`,
          cells: [
            <strong key="n" className="text-ink">
              {item.name}
            </strong>,
            <span key="d" className="line-clamp-2 max-w-md text-muted">
              {item.description}
            </span>,
            <span key="c" className="font-bold text-ink tabular-nums">
              {count}
            </span>,
            <WsBadge key="s">{item.status ?? 'Active'}</WsBadge>,
            actions(
              <WsAction
                key="edit"
                icon="edit"
                label={`Edit ${item.name}`}
                onClick={() => openDepartmentModal(item)}
              />,
              <WsAction
                key="del"
                icon="trash"
                label={`Delete ${item.name}`}
                danger
                onClick={() => {
                  if (count > 0) {
                    showToast('Reassign specialists before deleting this department.', 'info');
                    return;
                  }
                  openDeleteDepartment(item);
                }}
              />
            ),
          ],
        };
      }),
    };
  }

  if (view === 'All Bookings') {
    table = {
      columns: bookingColumns,
      rows: buildBookingRows(bookingsWithDate),
    };
  }

  if (view === 'Transaction Audit') {
    table = {
      columns: ['Transaction reference', 'Patient', 'Specialist', 'Method', 'Amount', 'Status', 'Date'],
      rows: payments.map((p) => ({
        id: p.id,
        search: `${p.txnId} ${p.bookingRef} ${p.patientName} ${p.doctorName} ${p.method} ${p.status}`,
        cells: [
          <strong key="id" className="font-mono text-xs text-ink">
            {p.txnId}
          </strong>,
          p.patientName,
          <span key="doc" className="text-muted">
            {p.doctorName}
          </span>,
          p.method,
          <strong key="amt" className="text-brand tabular-nums">
            {money(p.amount)}
          </strong>,
          <WsBadge key="st">{p.status}</WsBadge>,
          <span key="dt" className="text-muted">
            {safeDateLabel(p.createdAt)}
          </span>,
        ],
      })),
    };
  }

  if (view === 'Support Tickets') {
    table = {
      columns: ['Sender', 'Subject', 'Status', 'Received', 'Actions'],
      rows: tickets.map((t, i) => ({
        id: t.id,
        search: `${t.name} ${t.email} ${t.subject} ${t.message} ${t.status}`,
        cells: [
          <WsPerson key="p" name={t.name} detail={t.email} color={i} />,
          <div key="sub">
            <div className="font-bold text-ink">{t.subject}</div>
            <div className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted">{t.message}</div>
          </div>,
          <WsBadge key="st">{t.status}</WsBadge>,
          <span key="dt" className="text-muted">
            {safeDateLabel(t.createdAt)}
          </span>,
          actions(
            <WsAction
              key="view"
              icon="eye"
              label={`View ticket from ${t.name}`}
              onClick={() =>
                details(t.subject, [
                  ['From', t.name],
                  ['Email', t.email],
                  ['Status', t.status],
                  ['Date', safeDateLabel(t.createdAt)],
                  ['Message', t.message],
                ])
              }
            />,
            <button
              key="act"
              type="button"
              className={wsButton}
              onClick={() => handleTicketToggle(t)}
            >
              {t.status === 'Open' ? 'Resolve' : 'Reopen'}
            </button>
          ),
        ],
      })),
    };
  }

  // --- Analytics metrics & charts ---
  const paidCount = chartData.filter((b) => normalizePaymentLabel(b.payLabel) === 'Paid').length;
  const unpaidCount = chartData.length - paidCount;

  const metrics = [
    {
      title: 'Paid Revenue',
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
          title: 'Total Users',
          value: users.length,
          note: 'Accounts on the platform',
          icon: 'users',
          color: 'bg-[#eee6fb] text-[#623c9e]',
          tag: 'Accounts',
        },
    activeDay
      ? {
          title: 'Completed Visits',
          value: chartData.filter((b) => b.chartStatus === 'Completed').length,
          note: 'Consultations completed',
          icon: 'shield',
          color: 'bg-[#fff0df] text-[#8a4c18]',
          tag: 'Completed',
        }
      : {
          title: 'Active Specialists',
          value: doctors.filter((d) => !d.suspended && d.verified !== false).length,
          note: 'Verified medical specialists',
          icon: 'shield',
          color: 'bg-[#fff0df] text-[#8a4c18]',
          tag: 'Verified',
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
      const name = b.specialty || 'General Medicine';
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [chartData]);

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
          <button type="button" className={wsButton} onClick={() => go('All Bookings')}>
            All bookings <WsIcon name="arrow" size={16} />
          </button>
        )}
      </div>
      {activeDay && !chartData.length ? (
        <div className={`${wsPanel} p-6 text-sm text-muted`}>
          No bookings or earnings recorded for this date.
        </div>
      ) : (
        <WsTable
          key={`admin:${activeDay ?? range}`}
          columns={[...bookingColumns.slice(0, 3), 'Fee', ...bookingColumns.slice(3)]}
          rows={buildBookingRows(chartData, true)}
        />
      )}
    </section>
  );

  return (
    <WorkspaceShell
      roleLabel="Admin"
      navItems={navItems}
      activeView={view}
      onSelectView={go}
      profileName={user.name || 'MediNova Admin'}
      profileDetail="Administrator"
      onGoHome={onGoHome}
      onSignOut={onSignOut}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[.13em] text-brand uppercase">
            <span className="size-2 rounded-full bg-[#159e87]" />
            Administration
          </div>
          <h1 className="font-heading text-[clamp(1.65rem,3vw,2.15rem)] leading-tight font-extrabold tracking-[-.035em] text-ink">
            {analytics
              ? 'MediNova Admin Dashboard'
              : view === 'Departments'
              ? 'Medical Departments'
              : view}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {analytics
              ? 'Monitor platform operations, specialist activity, and financial health.'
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
                  placeholder="Search records…"
                  className={`${wsInput} pl-9`}
                />
              </label>
              {view === 'Doctor Verification' && (
                <button type="button" className={wsPrimary} onClick={openAddDoctorModal}>
                  <WsIcon name="plus" size={17} /> Add Specialist
                </button>
              )}
              {view === 'Departments' && (
                <button type="button" className={wsPrimary} onClick={() => openDepartmentModal()}>
                  <WsIcon name="plus" size={17} /> Add Department
                </button>
              )}
            </div>
          )
        )}
      </div>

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

      {view === 'Doctor Verification' && pendingApps.length > 0 && (
        <section className={`${wsPanel} mb-5 overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-[#f7fafa] px-5 py-3.5">
            <div>
              <h2 className="font-heading text-base font-extrabold text-ink">
                Pending Specialist Applications
              </h2>
              <p className="text-xs text-muted">
                Approve to activate their doctor portal and publish them to patients.
              </p>
            </div>
            <WsBadge>Pending</WsBadge>
          </div>
          <div className="divide-y divide-line">
            {pendingApps.map((app, i) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <WsPerson
                  name={app.name}
                  detail={`${app.specialty} · ${app.hospital}, ${app.city} · BMDC ${app.bmdcReg} · ${money(app.fee)}`}
                  color={i}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <WsAction
                    icon="eye"
                    label={`Inspect ${app.name}`}
                    onClick={() =>
                      details(`Application · ${app.name}`, [
                        ['BMDC Registration', app.bmdcReg],
                        ['Specialty', app.specialty],
                        ['Hospital', app.hospital],
                        ['City', app.city],
                        ['Fee', money(app.fee)],
                        ['Submitted', app.submittedAt],
                      ])
                    }
                  />
                  <button
                    type="button"
                    className={wsPrimary}
                    onClick={() => handleApplicationDecision(app.id, 'Approved')}
                  >
                    <WsIcon name="check" size={16} /> Approve
                  </button>
                  <button
                    type="button"
                    className={wsButton}
                    onClick={() => handleApplicationDecision(app.id, 'Rejected')}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {table && (
        <WsTable
          key={`${view}:${query}`}
          columns={table.columns}
          rows={table.rows.filter(matchesQuery)}
        />
      )}

      {modal && <WsModalForm modal={modal} close={() => setModal(null)} />}
    </WorkspaceShell>
  );
}
