import type { Appointment, Doctor, LabReport, Prescription } from '../types/telehealth';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'admin';
  phone?: string;
  age?: number;
  city?: string;
  bio?: string;
  avatar?: string;
  bloodGroup?: string;
  allergies?: string;
  medicineRemindersEnabled?: boolean;
  bmdcReg?: string;
  specialty?: string;
  hospital?: string;
  doctorId?: string;
  savedDoctorIds: string[];
  provider: 'email' | 'google';
}

export type PaymentMethod = 'Stripe' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank Card';

export interface PaymentRecord {
  id: string;
  txnId: string;
  bookingRef: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  amount: number;
  currency: 'BDT';
  method: PaymentMethod;
  bankName?: string;
  accountLast4?: string;
  status: 'Paid' | 'Pending' | 'Failed' | 'Cancelled' | 'Refunded' | 'Partial Refund';
  refundAmount?: number;
  refundMethod?: string;
  refundAccount?: string;
  createdAt: string;
}

export interface VitalReading {
  id: string;
  patientId: string;
  systolic: number;
  diastolic: number;
  heartRate: number;
  fastingGlucose: number;
  heightCm: number;
  weightKg: number;
  bmi: number;
  recordedAt: string;
}

export interface VitalAnalysisMetric {
  key: 'bp' | 'hr' | 'glucose' | 'bmi';
  label: string;
  value: string;
  unit: string;
  status: 'Normal' | 'Watch' | 'Elevated';
  trend: 'improving' | 'stable' | 'worsening';
  messageEn: string;
  messageBn: string;
}

export interface VitalAnalysisResponse {
  reading: VitalReading;
  previous: VitalReading | null;
  overall: 'improving' | 'stable' | 'needs-attention';
  summaryEn: string;
  summaryBn: string;
  recommendedDepartmentId: string;
  metrics: VitalAnalysisMetric[];
}

export interface WhatsappLogItem {
  id: string;
  patientId: string;
  phone: string;
  category: 'appointment' | 'medicine' | 'payment-reminder' | 'followup-reminder';
  message: string;
  createdAt: string;
}

export interface DoctorReminder {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  city: string;
  targetDate: string; // YYYY-MM-DD
  remindBeforeDays: number;
  note?: string;
  sendWhatsapp: boolean;
  sendEmail: boolean;
  lastWhatsappSentAt?: string;
  lastEmailSentAt?: string;
  createdAt: string;
  daysLeft?: number;
  isDueSoon?: boolean;
}

export interface AiTriageResult {
  language?: 'bn' | 'en';
  departmentId: string;
  departmentName: string;
  urgency: 'Routine' | 'Prompt (24–48h)' | 'Urgent Evaluation';
  summary: string;
  possibleCauses?: string[];
  selfCareTips?: string[];
  redFlags?: string[];
  recommendedQuestions: string[];
  safetyDisclaimer: string;
  recommendedDoctorIds: string[];
  recommendedDoctors: Doctor[];
}

export interface OperatorAnalytics {
  pipeline: string[];
  totals: {
    totalRevenue: number;
    totalAppointments: number;
    onlineCount: number;
    inPersonCount: number;
    avgRating: number;
  };
  perDoctor: {
    doctorId: string;
    doctorName: string;
    specialty: string;
    totalRevenue: number;
    totalAppointments: number;
    completionRate: number;
    onlineCount: number;
    inPersonCount: number;
    avgRating: number;
    monthlyVolume: Record<string, number>;
  }[];
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalUsers: number;
  totalDoctors: number;
  verifiedDoctors: number;
  activeAppointments: number;
  pendingApplications: number;
  openTickets: number;
  topSpecialties: { specialty: string; bookings: number; revenue: number }[];
}

export interface SupportTicket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}

// Held strictly in JS memory (never localStorage/sessionStorage); reload persistence comes from HttpOnly cookie.
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function clearAuthToken() {
  inMemoryToken = null;
}

const RAW_API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  if (!RAW_API_BASE) return path;
  return `${RAW_API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(resolveApiUrl(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export interface DoctorQueryResult {
  items: (Doctor & { verified?: boolean; suspended?: boolean })[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EnrichedAppointment extends Appointment {
  patientId?: string;
  patientName?: string;
  city?: string;
  paymentStatus?: 'Paid' | 'Unpaid' | 'Refunded' | 'Partial Refund';
  paymentDeadlineAt?: string;
  bookedViaAi?: boolean;
  autoCancelledReason?: string;
  refundAmount?: number;
  refundReason?: string;
  refundMethod?: string;
  refundAccount?: string;
  notes?: string;
  createdAt?: string;
  txnId?: string;
  bookingRef?: string;
}

export interface PrescriptionsResponse {
  items: (Prescription & { patientName?: string })[];
}

export interface LabReportsResponse {
  items: LabReport[];
}
