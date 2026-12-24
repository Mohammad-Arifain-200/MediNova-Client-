import { useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import { apiRequest, EnrichedAppointment, PaymentMethod, PaymentRecord } from '../lib/api';
import { formatCountdown } from '../lib/healthAssistant';
import { downloadReceiptInvoice } from '../lib/invoice';
import { Doctor, TimeSlot } from '../types/telehealth';
import { AppointmentReceiptCard } from './AppointmentReceiptCard';
import { DoctorAvatar } from './DoctorAvatar';
import { useToast } from './ToastProvider';

interface BookingModalProps {
  doctor: Doctor;
  patientName: string;
  patientPhone?: string;
  existingAppointment?: EnrichedAppointment | null;
  onClose: () => void;
  onConfirmed: (appointment: EnrichedAppointment, payment: PaymentRecord) => void;
  onGoToPortal: () => void;
}

const BANK_PRESETS = [
  { id: 'City Bank', short: 'City Bank', color: 'from-[#b91c1c] to-[#7f1d1d]' },
  { id: 'BRAC Bank', short: 'BRAC Bank', color: 'from-[#0369a1] to-[#1e3a8a]' },
  { id: 'DBBL Nexus', short: 'DBBL Nexus', color: 'from-[#15803d] to-[#14532d]' },
  { id: 'Eastern Bank', short: 'EBL Card', color: 'from-[#d97706] to-[#92400e]' },
  { id: 'Islami Bank', short: 'IBBL Card', color: 'from-[#0f766e] to-[#134e4a]' },
  { id: 'Standard Chartered', short: 'SCB Card', color: 'from-[#1d4ed8] to-[#0f172a]' },
];

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  caption: string;
  accent: string;
  badgeBg: string;
  icon: 'wallet' | 'card' | 'stripe';
}[] = [
  {
    id: 'bKash',
    label: 'bKash',
    caption: 'Mobile Wallet',
    accent: 'border-[#e2136e] bg-[#fdf2f7] dark:bg-[#2a1220]',
    badgeBg: 'bg-[#e2136e] text-white',
    icon: 'wallet',
  },
  {
    id: 'Nagad',
    label: 'Nagad',
    caption: 'Mobile Wallet',
    accent: 'border-[#f7941d] bg-[#fff7ed] dark:bg-[#2a1d0f]',
    badgeBg: 'bg-[#f7941d] text-white',
    icon: 'wallet',
  },
  {
    id: 'Rocket',
    label: 'Rocket',
    caption: 'DBBL Mobile',
    accent: 'border-[#8c3494] bg-[#faf2fb] dark:bg-[#231329]',
    badgeBg: 'bg-[#8c3494] text-white',
    icon: 'wallet',
  },
  {
    id: 'Bank Card',
    label: 'Bank Card',
    caption: 'BD Banks / Visa',
    accent: 'border-[#0f766e] bg-[#effaf8] dark:bg-[#10292b]',
    badgeBg: 'bg-[#0f766e] text-white',
    icon: 'card',
  },
  {
    id: 'Stripe',
    label: 'Stripe',
    caption: 'Global Cards',
    accent: 'border-[#635bff] bg-[#f3f2ff] dark:bg-[#1c1b36]',
    badgeBg: 'bg-[#635bff] text-white',
    icon: 'stripe',
  },
];

export function BookingModal({
  doctor,
  patientName,
  patientPhone,
  existingAppointment,
  onClose,
  onConfirmed,
  onGoToPortal,
}: BookingModalProps) {
  const { showToast } = useToast();
  const availableSlots = doctor.slots.filter((s) => s.available);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(availableSlots[0] ?? null);
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [walletPhone, setWalletPhone] = useState(patientPhone || '');
  const [walletPin, setWalletPin] = useState('');
  const [selectedBank, setSelectedBank] = useState(BANK_PRESETS[0].id);
  const [cardHolder, setCardHolder] = useState(patientName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [step, setStep] = useState<'slot' | 'payment' | 'done'>(
    existingAppointment ? 'payment' : 'slot'
  );
  const [loading, setLoading] = useState(false);
  const [createdApt, setCreatedApt] = useState<EnrichedAppointment | null>(
    existingAppointment ?? null
  );
  const [createdPayment, setCreatedPayment] = useState<PaymentRecord | null>(null);

  // If opened directly to pay an existing unpaid appointment, initialize payment session immediately
  useEffect(() => {
    if (!existingAppointment) return;
    let active = true;
    setLoading(true);
    apiRequest<{ payment: PaymentRecord; stripeConfigured?: boolean }>('/api/payments/init', {
      method: 'POST',
      body: JSON.stringify({
        appointmentId: existingAppointment.id,
        method,
      }),
    })
      .then((res) => {
        if (!active) return;
        setCreatedPayment(res.payment);
        setStripeConfigured(Boolean(res.stripeConfigured));
      })
      .catch((err) => {
        if (!active) return;
        showToast(err instanceof Error ? err.message : 'Unable to initialize payment.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [existingAppointment?.id]);

  const handleReserveAndInitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      showToast('Please select an available time slot.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const aptRes = await apiRequest<{ appointment: EnrichedAppointment }>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: doctor.id,
          date: selectedSlot.date,
          time: selectedSlot.time,
          mode: selectedSlot.mode,
          reason: reason.trim() || 'Routine specialist consultation',
        }),
      });
      const payRes = await apiRequest<{ payment: PaymentRecord; stripeConfigured?: boolean }>(
        '/api/payments/init',
        {
          method: 'POST',
          body: JSON.stringify({
            appointmentId: aptRes.appointment.id,
            method,
          }),
        }
      );
      setCreatedApt(aptRes.appointment);
      setCreatedPayment(payRes.payment);
      setStripeConfigured(Boolean(payRes.stripeConfigured));
      setStep('payment');
      showToast(
        'Slot reserved! Please complete payment now to confirm your appointment.',
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Slot unavailable.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdApt) return;

    const isMobileWallet = method === 'bKash' || method === 'Nagad' || method === 'Rocket';
    let accountLast4 = '';
    let bankName: string | undefined;

    if (isMobileWallet) {
      const digits = walletPhone.replace(/[^\d]/g, '');
      if (digits.length < 10) {
        showToast(`Enter your valid ${method} account number.`, 'warning');
        return;
      }
      if (walletPin.trim().length < 4) {
        showToast(`Enter your ${method} verification PIN.`, 'warning');
        return;
      }
      accountLast4 = digits.slice(-4);
    } else if (method === 'Bank Card') {
      const digits = cardNumber.replace(/[^\d]/g, '');
      if (digits.length < 12) {
        showToast('Enter a valid card number.', 'warning');
        return;
      }
      if (!cardHolder.trim()) {
        showToast('Enter the cardholder name.', 'warning');
        return;
      }
      if (cardExpiry.trim().length < 4 || cardCvv.trim().length < 3) {
        showToast('Enter card expiry date and security code.', 'warning');
        return;
      }
      accountLast4 = digits.slice(-4);
      bankName = selectedBank;
    } else if (method === 'Stripe') {
      if (stripeConfigured && createdPayment) {
        await handleLaunchStripeCheckout();
        return;
      }
      const digits = cardNumber.replace(/[^\d]/g, '');
      if (digits.length < 12) {
        showToast('Enter a valid card number for Stripe checkout.', 'warning');
        return;
      }
      if (cardExpiry.trim().length < 4 || cardCvv.trim().length < 3) {
        showToast('Enter card expiry date and CVC.', 'warning');
        return;
      }
      accountLast4 = digits.slice(-4);
      bankName = 'Stripe Card';
    }

    setLoading(true);
    try {
      // Ensure a payment record exists for this appointment
      let paymentId = createdPayment?.id;
      if (!paymentId) {
        const initRes = await apiRequest<{ payment: PaymentRecord; stripeConfigured?: boolean }>(
          '/api/payments/init',
          {
            method: 'POST',
            body: JSON.stringify({
              appointmentId: createdApt.id,
              method,
              bankName,
              accountLast4,
            }),
          }
        );
        paymentId = initRes.payment.id;
        setCreatedPayment(initRes.payment);
      }

      const res = await apiRequest<{ payment: PaymentRecord; appointment: EnrichedAppointment | null }>(
        '/api/payments/complete',
        {
          method: 'POST',
          body: JSON.stringify({
            paymentId,
            outcome: 'success',
            method,
            bankName,
            accountLast4,
          }),
        }
      );

      const finalApt: EnrichedAppointment = res.appointment ?? {
        ...createdApt,
        paymentStatus: 'Paid',
        paymentDeadlineAt: undefined,
      };
      setCreatedApt(finalApt);
      setCreatedPayment(res.payment);
      onConfirmed(finalApt, res.payment);
      setWalletPin('');
      setCardCvv('');
      setStep('done');
      showToast(`Payment confirmed via ${res.payment.method} (${res.payment.txnId})!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to complete payment.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!createdPayment || !createdApt) {
      onClose();
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/api/payments/complete', {
        method: 'POST',
        body: JSON.stringify({ paymentId: createdPayment.id, outcome: 'cancel' }),
      });
      showToast('Booking cancelled and slot released.', 'info');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel booking.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchStripeCheckout = async () => {
    if (!createdPayment) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ url: string }>('/api/payments/stripe/session', {
        method: 'POST',
        body: JSON.stringify({ paymentId: createdPayment.id }),
      });
      if (res.url && /^https:\/\/checkout\.stripe\.com\//.test(res.url)) {
        window.location.assign(res.url);
      } else {
        showToast('Received an unexpected Stripe checkout URL.', 'error');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start Stripe Checkout.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const activeDeadline = formatCountdown(createdApt?.paymentDeadlineAt);
  const formattedCardPreview = cardNumber
    .replace(/[^\d]/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 rounded-3xl w-full max-w-xl p-6 sm:p-7 space-y-5 card-surface relative my-auto max-h-[94vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking modal"
          className="absolute top-4 right-4 w-9 h-9 rounded-full border border-[#dce7f4] dark:border-slate-700 flex items-center justify-center text-[#556b88] hover:text-[#0b1f3a] dark:hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 pr-8">
          <DoctorAvatar src={doctor.avatar} name={doctor.name} size="md" />
          <div className="min-w-0">
            <p className="text-[11.5px] font-bold text-[#0d9488] uppercase tracking-wide">
              {doctor.specialty} · BMDC {doctor.bmdcReg}
            </p>
            <h2 className="font-display text-[19px] font-extrabold text-[#0b1f3a] dark:text-white truncate">
              {doctor.name}
            </h2>
            <p className="text-xs font-medium text-[#3b5472] dark:text-slate-300 inline-flex items-center gap-1 mt-0.5 truncate max-w-full">
              <Building2 className="w-3.5 h-3.5 text-[#0d9488] shrink-0" />
              <span className="truncate">
                Chamber: {doctor.hospital}, {doctor.city}
              </span>
            </p>
          </div>
        </div>

        {step === 'slot' && (
          <form onSubmit={handleReserveAndInitPayment} className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#0b1f3a] dark:text-white">
                1. Pick an Available Slot
              </p>
              {availableSlots.length === 0 ? (
                <p className="text-sm text-rose-600">No open slots currently available.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {availableSlots.map((slot) => {
                    const active = selectedSlot?.id === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#e7f7f5] dark:bg-[#123338] border-[#0d9488]'
                            : 'bg-[#f4f8fc] dark:bg-[#0b1629] border-[#dce7f4] dark:border-slate-700 hover:border-[#0d9488]'
                        }`}
                      >
                        <p className="text-sm font-bold text-[#0b1f3a] dark:text-white tabular-nums">
                          {slot.day} · {slot.time}
                        </p>
                        <p className="text-xs text-[#556b88] dark:text-slate-300 inline-flex items-center gap-1 mt-0.5">
                          {slot.mode === 'Online Video' ? (
                            <Video className="w-3 h-3 text-[#0d9488]" />
                          ) : (
                            <MapPin className="w-3 h-3 text-[#124d8c]" />
                          )}
                          {slot.date} · {slot.mode}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#0b1f3a] dark:text-white">
                2. Reason for Visit
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe your symptoms or checkup goal..."
                className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 p-3 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
              />
            </div>

            <div className="rounded-xl bg-[#eefaf7] dark:bg-[#10292d] border border-[#c6eee4] dark:border-teal-800/60 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#115e59] dark:text-[#99f6e4]">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                <strong>Immediate Payment:</strong> Pay right after picking your slot (Online &amp; In-Person).{' '}
                Missed consultations qualify for a <strong>60% refund</strong>.
              </span>
            </div>

            <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#ebf1f9] dark:border-slate-800">
              <div>
                <p className="text-[11px] text-[#556b88] dark:text-slate-400">Total Upfront Fee</p>
                <p className="font-display text-2xl font-extrabold text-[#124d8c] dark:text-[#60a5fa] tabular-nums">
                  ৳{doctor.fee.toLocaleString()}
                </p>
              </div>
              <button
                type="submit"
                disabled={loading || !selectedSlot}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:from-[#0f766e] hover:to-[#0369a1] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {loading ? 'Reserving...' : 'Continue to Payment'}
              </button>
            </div>
          </form>
        )}

        {step === 'payment' && createdApt && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            {/* Summary strip */}
            <div className="rounded-2xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#556b88] dark:text-slate-400">Booking Token</span>
                <span className="font-mono font-bold text-[#124d8c] dark:text-[#60a5fa]">
                  {createdApt.tokenNumber}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#556b88] dark:text-slate-400">Appointment</span>
                <span className="font-semibold text-[#0b1f3a] dark:text-white text-xs sm:text-sm tabular-nums">
                  {createdApt.date} · {createdApt.time} ({createdApt.mode})
                </span>
              </div>
              {createdApt.bookedViaAi && activeDeadline && !activeDeadline.expired && (
                <div className="flex items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-300">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    AI booking hold
                  </span>
                  <span className="font-bold tabular-nums">{activeDeadline.label}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-[#e1ebf5] dark:border-slate-800">
                <span className="font-semibold text-[#0b1f3a] dark:text-white">Amount Due</span>
                <span className="font-display text-xl font-extrabold text-[#0d9488] tabular-nums">
                  ৳{(createdPayment?.amount ?? createdApt.fee).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#0b1f3a] dark:text-white">
                Select Payment Method
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PAYMENT_OPTIONS.map((opt) => {
                  const active = method === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMethod(opt.id)}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        active
                          ? `${opt.accent} ring-1 ring-current/15 shadow-xs`
                          : 'bg-white dark:bg-[#0b1629] border-[#dce7f4] dark:border-slate-700 hover:border-[#0d9488]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg ${opt.badgeBg} flex items-center justify-center shrink-0`}
                      >
                        {opt.icon === 'wallet' ? (
                          <Smartphone className="w-4 h-4" />
                        ) : (
                          <CreditCard className="w-4 h-4" />
                        )}
                      </span>
                      <span className="text-[11.5px] font-bold text-[#0b1f3a] dark:text-white leading-tight">
                        {opt.label}
                      </span>
                      <span className="text-[10px] text-[#5c728f] dark:text-slate-400 leading-none">
                        {opt.caption}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* bKash / Nagad / Rocket Form */}
            {(method === 'bKash' || method === 'Nagad' || method === 'Rocket') && (
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  method === 'bKash'
                    ? 'border-[#f4b3cf] bg-[#fff5f9] dark:bg-[#23101a] dark:border-[#6e1c43]'
                    : method === 'Nagad'
                    ? 'border-[#fbd3a2] bg-[#fffaf3] dark:bg-[#241a0d] dark:border-[#7c4d12]'
                    : 'border-[#dfb8e2] bg-[#fcf5fd] dark:bg-[#1f1024] dark:border-[#5f2266]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#0b1f3a] dark:text-white">
                    {method} Mobile Wallet Checkout
                  </p>
                  <span className="text-[11px] font-semibold text-[#556b88] dark:text-slate-300 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Encrypted
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                      {method} Account Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={walletPhone}
                      onChange={(e) => setWalletPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                      {method} PIN
                    </label>
                    <input
                      type="password"
                      required
                      maxLength={6}
                      value={walletPin}
                      onChange={(e) => setWalletPin(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="•••••"
                      className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Bank Card Form */}
            {method === 'Bank Card' && (
              <div className="rounded-2xl border border-[#cfe5e2] dark:border-teal-800/70 bg-[#f4fbfa] dark:bg-[#0e2225] p-4 space-y-3">
                <p className="text-xs font-extrabold text-[#0b1f3a] dark:text-white">
                  Choose Your Bank Card
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BANK_PRESETS.map((bank) => {
                    const active = selectedBank === bank.id;
                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank.id)}
                        className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? `bg-gradient-to-r ${bank.color} text-white border-transparent shadow-xs`
                            : 'bg-white dark:bg-[#0f1b2e] border-[#d6e4f2] dark:border-slate-700 text-[#0b1f3a] dark:text-slate-200 hover:border-[#0d9488]'
                        }`}
                      >
                        <p className="text-[11.5px] font-bold truncate">{bank.short}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Name on card"
                      className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                      Card Number
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      value={formattedCardPreview}
                      onChange={(e) =>
                        setCardNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 16))
                      }
                      placeholder="4532 •••• •••• 1024"
                      className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm font-mono text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                      Expiry (MM/YY)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="08/28"
                      className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm font-mono text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                      CVV / CVC
                    </label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="•••"
                      className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm font-mono text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Stripe Form */}
            {method === 'Stripe' && (
              <div className="rounded-2xl border border-[#d6d3ff] dark:border-[#413cb8] bg-[#f5f4ff] dark:bg-[#191833] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#0b1f3a] dark:text-white">
                    Stripe Encrypted Checkout
                  </p>
                  <span className="text-[11px] font-semibold text-[#635bff] inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    PCI Protected
                  </span>
                </div>

                {stripeConfigured ? (
                  <p className="text-xs text-[#4b5873] dark:text-slate-300">
                    Click confirm to continue directly to Stripe’s hosted checkout page.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                        Card Number
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        value={formattedCardPreview}
                        onChange={(e) =>
                          setCardNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 16))
                        }
                        placeholder="4242 4242 4242 4242"
                        className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm font-mono text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#635bff]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="12/28"
                        className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm font-mono text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#635bff]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11.5px] font-semibold text-[#334b6b] dark:text-slate-300">
                        CVC
                      </label>
                      <input
                        type="password"
                        required
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="•••"
                        className="w-full rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2.5 text-sm font-mono text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#635bff]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11.5px] text-[#5c728f] dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0d9488] shrink-0" />
              256-bit encrypted transaction. Only the last 4 digits are kept on your receipt.
            </p>

            <div className="flex flex-col-reverse sm:flex-row items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={handleCancelBooking}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-rose-300 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
              >
                {existingAppointment ? 'Close' : 'Cancel Booking'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`flex-1 w-full py-3 rounded-xl text-white text-sm font-bold cursor-pointer disabled:opacity-60 transition-all ${
                  method === 'bKash'
                    ? 'bg-[#e2136e] hover:bg-[#c51060]'
                    : method === 'Nagad'
                    ? 'bg-[#f7941d] hover:bg-[#df8012]'
                    : method === 'Rocket'
                    ? 'bg-[#8c3494] hover:bg-[#75297c]'
                    : method === 'Stripe'
                    ? 'bg-[#635bff] hover:bg-[#5148e5]'
                    : 'bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:brightness-105'
                }`}
              >
                {loading
                  ? 'Processing Payment...'
                  : `Pay ৳${(createdPayment?.amount ?? createdApt.fee).toLocaleString()} with ${method}`}
              </button>
            </div>
          </form>
        )}

        {step === 'done' && createdApt && createdPayment && (
          <div className="space-y-4 py-1">
            <AppointmentReceiptCard
              appointment={createdApt}
              payment={createdPayment}
              patientName={patientName}
              onDownload={() => downloadReceiptInvoice(createdApt, createdPayment, patientName)}
            />

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToPortal();
                }}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Patient Portal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
