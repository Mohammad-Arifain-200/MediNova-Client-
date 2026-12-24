import { Check, Clock, Download, RotateCcw, XCircle } from 'lucide-react';
import { EnrichedAppointment, PaymentRecord } from '../lib/api';
import { downloadReceiptInvoice } from '../lib/invoice';

interface AppointmentReceiptCardProps {
  appointment: EnrichedAppointment;
  payment?: PaymentRecord | null;
  patientName?: string;
  compact?: boolean;
  onDownload?: () => void;
}

export function AppointmentReceiptCard({
  appointment,
  payment,
  patientName = 'Patient',
  compact = false,
  onDownload,
}: AppointmentReceiptCardProps) {
  const isPaid = appointment.paymentStatus === 'Paid' || payment?.status === 'Paid';
  const isPartialRefund =
    appointment.paymentStatus === 'Partial Refund' || payment?.status === 'Partial Refund';
  const isRefunded = appointment.paymentStatus === 'Refunded' || payment?.status === 'Refunded';
  const isCancelled = appointment.status === 'Cancelled' && !isRefunded;

  const refundAmount = appointment.refundAmount ?? payment?.refundAmount ?? 0;
  const netPaid = isRefunded
    ? 0
    : isPartialRefund
    ? Math.max(0, appointment.fee - refundAmount)
    : appointment.fee;

  const badge = isPartialRefund
    ? {
        label: '60% Refunded',
        cls: 'bg-[#e6f7ef] text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-300',
        icon: RotateCcw,
      }
    : isRefunded
    ? {
        label: 'Refunded',
        cls: 'bg-[#e6f7ef] text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-300',
        icon: RotateCcw,
      }
    : isCancelled
    ? {
        label: 'Cancelled',
        cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
        icon: XCircle,
      }
    : isPaid
    ? {
        label: 'Confirmed',
        cls: 'bg-[#e6f7ef] text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-300',
        icon: Check,
      }
    : {
        label: 'Booked · Pay Soon',
        cls: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
        icon: Clock,
      };
  const BadgeIcon = badge.icon;

  const locationText = appointment.city
    ? `${appointment.city}`
    : appointment.hospital || 'MediNova Clinic';

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    downloadReceiptInvoice(appointment, payment, patientName);
  };

  return (
    <div
      className={`w-full mx-auto bg-white dark:bg-[#0f1b2e] border border-[#d6e6eb] dark:border-slate-700 rounded-[22px] overflow-hidden shadow-[0_14px_34px_-18px_rgba(15,61,76,0.22)] text-left ${
        compact ? 'max-w-[320px]' : 'max-w-[400px]'
      }`}
    >
      {/* Ice-blue top header */}
      <div
        className={`bg-[#eef7f9] dark:bg-[#112432] border-b border-[#dbeaf0] dark:border-slate-700/80 text-center ${
          compact ? 'px-4 py-4' : 'px-6 py-5'
        }`}
      >
        <div className="inline-flex items-center justify-center gap-2 mb-1.5">
          {/* MediNova cross-pulse brand mark */}
          <svg
            width={compact ? 22 : 26}
            height={compact ? 22 : 26}
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
          >
            <rect x="12" y="2" width="12" height="32" rx="3.5" fill="#469bb3" />
            <rect x="2" y="12" width="32" height="12" rx="3.5" fill="#469bb3" />
            <path
              d="M5 18H11.5L14 13L17.5 23L20.5 15.5L22.5 18H31"
              stroke="white"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span
            className={`font-display font-bold tracking-[-0.02em] text-[#469bb3] dark:text-[#67e8f9] ${
              compact ? 'text-[17px]' : 'text-[20px]'
            }`}
          >
            MediNova
          </span>
        </div>
        <h3
          className={`font-display font-extrabold text-[#0b151e] dark:text-white tracking-[-0.025em] leading-tight ${
            compact ? 'text-[17px]' : 'text-[22px]'
          }`}
        >
          Appointment Booking Receipt
        </h3>
      </div>

      {/* Body */}
      <div className={`${compact ? 'p-4 space-y-3.5' : 'p-6 space-y-5'}`}>
        {/* Booking ID + status badge */}
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#e5edf1] dark:border-slate-700/80">
          <p
            className={`font-display font-extrabold text-[#0b151e] dark:text-white tabular-nums ${
              compact ? 'text-[12.5px]' : 'text-[15px]'
            }`}
          >
            Booking ID: {appointment.tokenNumber}
          </p>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold whitespace-nowrap shrink-0 ${
              compact ? 'text-[10.5px]' : 'text-[12px]'
            } ${badge.cls}`}
          >
            <BadgeIcon className="w-3.5 h-3.5 stroke-[2.6]" />
            {badge.label}
          </span>
        </div>

        {/* Doctor & Appointment Details */}
        <div className="space-y-1.5 pb-3.5 border-b border-[#e5edf1] dark:border-slate-700/80">
          <p
            className={`font-display font-bold text-[#0b151e] dark:text-white mb-2 ${
              compact ? 'text-[13px]' : 'text-[15px]'
            }`}
          >
            Doctor &amp; Appointment Details
          </p>
          <div className={`space-y-1 text-[#263746] dark:text-slate-300 ${compact ? 'text-[12px]' : 'text-[13.5px]'}`}>
            <p>
              <span className="font-medium text-[#445869] dark:text-slate-400">Doctor:</span>{' '}
              {appointment.doctorName}
            </p>
            <p>
              <span className="font-medium text-[#445869] dark:text-slate-400">Speciality:</span>{' '}
              {appointment.specialty}
            </p>
            <p>
              <span className="font-medium text-[#445869] dark:text-slate-400">Location:</span>{' '}
              {locationText}
            </p>
            <p className="tabular-nums">
              <span className="font-medium text-[#445869] dark:text-slate-400">Date:</span>{' '}
              {appointment.date}
            </p>
            <p className="tabular-nums">
              <span className="font-medium text-[#445869] dark:text-slate-400">Time:</span>{' '}
              {appointment.time}
            </p>
          </div>
        </div>

        {/* Fee Breakdown */}
        <div className="space-y-2">
          <p
            className={`font-display font-bold text-[#0b151e] dark:text-white ${
              compact ? 'text-[13px]' : 'text-[15px]'
            }`}
          >
            Fee Breakdown
          </p>
          <div className={`space-y-1.5 ${compact ? 'text-[12px]' : 'text-[13.5px]'}`}>
            <div className="flex items-center justify-between text-[#263746] dark:text-slate-300">
              <span>Consultation Fee:</span>
              <span className="tabular-nums font-medium">৳{appointment.fee.toLocaleString()}</span>
            </div>

            {(isPartialRefund || isRefunded) && refundAmount > 0 && (
              <>
                <div className="flex items-center justify-between text-[#15803d] dark:text-emerald-400 font-medium">
                  <span>{isPartialRefund ? 'Missed Visit Refund (60%):' : 'Refund Issued:'}</span>
                  <span className="tabular-nums">-৳{refundAmount.toLocaleString()}</span>
                </div>
                {(appointment.refundMethod || appointment.refundAccount) && (
                  <div className="flex items-center justify-between text-[11.5px] text-[#15803d] dark:text-emerald-300">
                    <span>Refund Destination:</span>
                    <span className="font-semibold">
                      {[appointment.refundMethod, appointment.refundAccount].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                )}
              </>
            )}

            <div
              className={`flex items-center justify-between pt-2 font-display font-extrabold text-[#0b151e] dark:text-white ${
                compact ? 'text-[14px]' : 'text-[16px]'
              }`}
            >
              <span>{isPaid || isPartialRefund || isRefunded ? 'Total Paid:' : 'Total Due:'}</span>
              <span className="tabular-nums">৳{netPaid.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Download Receipt Button */}
        <button
          type="button"
          onClick={handleDownload}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#348fa9] hover:bg-[#2a7b92] active:scale-[0.99] text-white font-bold shadow-xs transition-all cursor-pointer ${
            compact ? 'py-2.5 px-4 text-[13px]' : 'py-3 px-5 text-[14.5px]'
          }`}
        >
          <Download className="w-4 h-4 stroke-[2.2]" />
          Download Receipt
        </button>
      </div>
    </div>
  );
}
