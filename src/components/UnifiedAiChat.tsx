import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  HeartPulse,
  Loader2,
  LogIn,
  MapPin,
  Mic,
  MicOff,
  Send,
  Stethoscope,
  Video,
} from 'lucide-react';
import {
  apiRequest,
  EnrichedAppointment,
  VitalAnalysisResponse,
} from '../lib/api';
import {
  AssistantLang,
  createVoiceRecognizer,
  detectLanguage,
  formatCountdown,
  isVoiceSupported,
  speakReply,
  stopSpeaking,
} from '../lib/healthAssistant';
import { AppRoute, ConsultationMode, Doctor } from '../types/telehealth';
import { AppointmentReceiptCard } from './AppointmentReceiptCard';
import { DoctorAvatar } from './DoctorAvatar';
import { useToast } from './ToastProvider';

interface BookingDraft {
  active?: boolean;
  city?: string;
  departmentId?: string;
  doctorId?: string;
  mode?: ConsultationMode;
  date?: string;
  time?: string;
  reason?: string;
}

interface GuideResponse {
  lang: AssistantLang;
  reply: string;
  draft?: BookingDraft | null;
  bookingStep?: 'city-and-problem' | 'city' | 'problem' | 'doctor' | 'mode' | 'time';
  cityOptions?: string[];
  problemOptions?: string[];
  modeOptions?: { label: string; value: ConsultationMode }[];
  slotOptions?: { date: string; time: string; label: string }[];
  departmentId?: string;
  departmentName?: string;
  recommendedDoctors?: Doctor[];
  bookedAppointment?: EnrichedAppointment;
  requiresAuth?: boolean;
  redirectToLogin?: boolean;
  vitalsSummary?: VitalAnalysisResponse;
  urgency?: 'Routine' | 'Prompt (24–48h)' | 'Urgent Evaluation';
  possibleCauses?: string[];
  selfCareTips?: string[];
  redFlags?: string[];
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  lang?: AssistantLang;
  text: string;
  bookingStep?: 'city-and-problem' | 'city' | 'problem' | 'doctor' | 'mode' | 'time';
  cityOptions?: string[];
  problemOptions?: string[];
  modeOptions?: { label: string; value: ConsultationMode }[];
  slotOptions?: { date: string; time: string; label: string }[];
  recommendedDoctors?: Doctor[];
  bookedAppointment?: EnrichedAppointment;
  departmentId?: string;
  departmentName?: string;
  requiresAuth?: boolean;
  vitalsSummary?: VitalAnalysisResponse;
  urgency?: 'Routine' | 'Prompt (24–48h)' | 'Urgent Evaluation';
  possibleCauses?: string[];
  selfCareTips?: string[];
  redFlags?: string[];
}

interface UnifiedAiChatProps {
  compact?: boolean;
  isAuthenticated?: boolean;
  userPhone?: string;
  onBookDoctor: (doctor: Doctor) => void;
  onSelectDepartment?: (departmentId: string) => void;
  onNavigate?: (route: AppRoute) => void;
  onAppointmentBooked?: (apt: EnrichedAppointment) => void;
  onPayAppointment?: (apt: EnrichedAppointment) => void;
}

const EXACT_EN_WELCOME =
  'Hi! I\'m your MediNova AI assistant. Describe your symptoms for guidance, or say "Book an appointment" — I\'ll ask for your city and concern, match available online or clinic slots, and confirm your booking.';

const WELCOME_BY_LANG: Record<AssistantLang, { full: string; compact: string }> = {
  bn: {
    compact:
      'হ্যালো! আমি আপনার MediNova AI অ্যাসিস্ট্যান্ট। আপনার উপসর্গ লিখে পরামর্শ নিন, অথবা বলুন "অ্যাপয়েন্টমেন্ট বুক করবো" — আমি আপনার শহর ও সমস্যা জেনে অনলাইন বা চেম্বার স্লট মিলিয়ে বুকিং কনফার্ম করব।',
    full:
      'হ্যালো! আমি আপনার MediNova AI অ্যাসিস্ট্যান্ট। আপনার উপসর্গ লিখে পরামর্শ নিন, অথবা বলুন "অ্যাপয়েন্টমেন্ট বুক করবো" — আমি আপনার শহর ও সমস্যা জেনে অনলাইন বা চেম্বার স্লট মিলিয়ে বুকিং কনফার্ম করব।',
  },
  en: {
    compact: EXACT_EN_WELCOME,
    full: EXACT_EN_WELCOME,
  },
};

const QUICK_PROMPTS: Record<AssistantLang, string[]> = {
  bn: [
    'আমি একটি অ্যাপয়েন্টমেন্ট বুক করতে চাই',
    'আমার তিন দিন ধরে জ্বর ও কাশি হচ্ছে',
    'আমার প্রেসার ও সুগার কেমন আছে?',
  ],
  en: [
    'I want to book an appointment',
    'I have migraine headaches for 3 days',
    'Check my daily vitals trend',
  ],
};

function getDoctorTimeSummary(doc: Doctor) {
  const online = doc.slots.filter((s) => s.available && s.mode === 'Online Video');
  const offline = doc.slots.filter((s) => s.available && s.mode === 'In-Person');
  return {
    online: online.length > 0 ? online.map((s) => s.time).slice(0, 2).join(', ') : '5:00 PM – 9:00 PM',
    offline: offline.length > 0 ? offline.map((s) => s.time).slice(0, 2).join(', ') : '10:00 AM – 2:00 PM',
  };
}

export function UnifiedAiChat({
  compact = false,
  isAuthenticated = false,
  onSelectDepartment,
  onNavigate,
  onAppointmentBooked,
  onPayAppointment,
}: UnifiedAiChatProps) {
  const { showToast } = useToast();
  const [selectedLang, setSelectedLang] = useState<AssistantLang>('en');
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [bookingDraft, setBookingDraft] = useState<BookingDraft | null>(null);
  const recognizerRef = useRef<{ start: () => Promise<void>; stop: () => void } | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      lang: 'en',
      text: compact ? WELCOME_BY_LANG.en.compact : WELCOME_BY_LANG.en.full,
    },
  ]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  const handleLanguageChange = (next: AssistantLang) => {
    setSelectedLang(next);
    stopSpeaking();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome'
          ? {
              ...m,
              lang: next,
              text: compact ? WELCOME_BY_LANG[next].compact : WELCOME_BY_LANG[next].full,
            }
          : m
      )
    );
  };

  const sendMessage = async (
    rawText: string,
    opts?: { fromVoice?: boolean; draftOverride?: BookingDraft | null }
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const usedVoice = Boolean(opts?.fromVoice);
    const activeDraft = opts && 'draftOverride' in opts ? opts.draftOverride : bookingDraft;
    const messageLang = detectLanguage(trimmed, selectedLang);

    // Sync visible language toggle with detected spoken/typed language
    if (messageLang !== selectedLang) {
      setSelectedLang(messageLang);
    }

    // Never let AI speak spontaneously when user types
    if (!usedVoice) stopSpeaking();

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed, lang: messageLang },
    ]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiRequest<GuideResponse>('/api/ai/guide', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          lang: messageLang,
          autoDetectLang: true,
          draft: activeDraft ?? undefined,
        }),
      });

      if (data.lang === 'bn' || data.lang === 'en') {
        setSelectedLang(data.lang);
      }

      setBookingDraft(data.draft ?? null);

      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        lang: data.lang,
        text: data.reply,
        bookingStep: data.bookingStep,
        cityOptions: data.cityOptions,
        problemOptions: data.problemOptions,
        modeOptions: data.modeOptions,
        slotOptions: data.slotOptions,
        recommendedDoctors: data.recommendedDoctors,
        bookedAppointment: data.bookedAppointment,
        departmentId: data.departmentId,
        departmentName: data.departmentName,
        requiresAuth: data.requiresAuth,
        vitalsSummary: data.vitalsSummary,
        urgency: data.urgency,
        possibleCauses: data.possibleCauses,
        selfCareTips: data.selfCareTips,
        redFlags: data.redFlags,
      };
      setMessages((prev) => [...prev, replyMsg]);

      if (data.bookedAppointment) {
        onAppointmentBooked?.(data.bookedAppointment);
        showToast(
          data.lang === 'bn'
            ? 'অ্যাপয়েন্টমেন্ট বুক হয়েছে! ২ ঘণ্টার মধ্যে পেমেন্ট না করলে অটো বাতিল হয়ে যাবে।'
            : 'Appointment booked! Pay within 2 hours or it will be auto-cancelled.',
          'success'
        );
      }

      // STRICT RULE: AI speaks ONLY when the patient used voice input for this turn
      if (usedVoice && data.reply) {
        speakReply(data.reply.replace(/\*\*/g, ''), data.lang);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach AI Guide.';
      showToast(errMsg, 'error');
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, sender: 'assistant', text: errMsg },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = async () => {
    if (!isVoiceSupported()) {
      showToast(
        selectedLang === 'bn'
          ? 'এই ব্রাউজারে ভয়েস ইনপুট সাপোর্ট করে না। অনুগ্রহ করে Chrome বা Edge ব্যবহার করুন।'
          : 'Voice input is not supported in this browser. Please try Chrome or Edge.',
        'warning'
      );
      return;
    }
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = createVoiceRecognizer(
      selectedLang,
      (transcript) => {
        setInput('');
        sendMessage(transcript, { fromVoice: true });
      },
      () => setListening(false),
      (errText) => {
        showToast(errText, 'warning');
        setListening(false);
      },
      (interimText) => {
        setInput(interimText);
      }
    );
    if (!rec) return;
    recognizerRef.current = rec;
    stopSpeaking();
    setListening(true);
    await rec.start();
  };

  const quickPrompts = QUICK_PROMPTS[selectedLang];

  const renderReplyText = (text: string) =>
    text.split('**').map((chunk, i) =>
      i % 2 === 1 ? (
        <strong key={i} className="font-bold">
          {chunk}
        </strong>
      ) : (
        <span key={i}>{chunk}</span>
      )
    );

  return (
    <div className="flex flex-col h-full">
      {/* Message List */}
      <div
        className={`flex-1 overflow-y-auto space-y-3 ${
          compact ? 'p-3.5 max-h-[340px]' : 'p-5 sm:p-6 max-h-[560px] min-h-[340px]'
        }`}
      >
        {messages.map((msg) => {
          const countdown = formatCountdown(msg.bookedAppointment?.paymentDeadlineAt);
          return (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`rounded-2xl space-y-3 ${
                  compact
                    ? 'max-w-[95%] p-3 text-[12.5px]'
                    : 'max-w-[94%] sm:max-w-[84%] p-4 text-[14px]'
                } ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-[#0d9488] to-[#0284c7] text-white'
                    : 'bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 text-[#0b1f3a] dark:text-slate-100'
                }`}
              >
                <p className="leading-relaxed whitespace-pre-wrap">{renderReplyText(msg.text)}</p>

                {/* Clinical AI Insight Box (Causes, Self-Care, Red Flags) */}
                {msg.sender === 'assistant' &&
                  (msg.urgency ||
                    (msg.possibleCauses && msg.possibleCauses.length > 0) ||
                    (msg.selfCareTips && msg.selfCareTips.length > 0) ||
                    (msg.redFlags && msg.redFlags.length > 0)) && (
                    <div className="rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 p-3 space-y-2 text-[11.5px]">
                      {msg.urgency && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#124d8c] dark:text-[#60a5fa]">
                            {msg.departmentName || (msg.lang === 'bn' ? 'চিকিৎসা পরামর্শ' : 'Clinical Guidance')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              msg.urgency === 'Urgent Evaluation'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : msg.urgency === 'Prompt (24–48h)'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {msg.urgency}
                          </span>
                        </div>
                      )}
                      {msg.possibleCauses && msg.possibleCauses.length > 0 && (
                        <div>
                          <p className="font-bold text-[#0b1f3a] dark:text-white">
                            {msg.lang === 'bn' ? 'সম্ভাব্য কারণ:' : 'Possible causes:'}
                          </p>
                          <p className="text-[#455c78] dark:text-slate-300">
                            {msg.possibleCauses.join(' · ')}
                          </p>
                        </div>
                      )}
                      {msg.selfCareTips && msg.selfCareTips.length > 0 && (
                        <div>
                          <p className="font-bold text-[#0f766e] dark:text-[#5eead4]">
                            {msg.lang === 'bn' ? 'প্রাথমিক যত্ন:' : 'Safe home care:'}
                          </p>
                          <ul className="list-disc list-inside text-[#455c78] dark:text-slate-300 space-y-0.5">
                            {msg.selfCareTips.slice(0, 3).map((tip, idx) => (
                              <li key={idx}>{tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.redFlags && msg.redFlags.length > 0 && (
                        <div>
                          <p className="font-bold text-rose-600 dark:text-rose-400">
                            {msg.lang === 'bn' ? 'কখন দ্রুত ডাক্তার দেখাবেন:' : 'Seek urgent care if:'}
                          </p>
                          <p className="text-[#5c4350] dark:text-rose-200/90">
                            {msg.redFlags.slice(0, 2).join(' · ')}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                {/* Step 1: Clickable City & Problem Chips */}
                {(msg.bookingStep === 'city' || msg.bookingStep === 'city-and-problem') &&
                  msg.cityOptions && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-bold text-[#124d8c] dark:text-[#60a5fa]">
                        {msg.lang === 'bn' ? '১) আপনার শহর বাছাই করুন:' : '1) Select your city:'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.cityOptions.map((city) => (
                          <button
                            key={city}
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              sendMessage(city, {
                                draftOverride: { ...(bookingDraft ?? {}), active: true, city },
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0f1b2e] border border-[#cfe3f2] dark:border-slate-700 hover:border-[#0d9488] hover:text-[#0d9488] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <MapPin className="w-3 h-3 text-[#0d9488]" />
                            {city}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {(msg.bookingStep === 'problem' || msg.bookingStep === 'city-and-problem') &&
                  msg.problemOptions && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-bold text-[#0f766e] dark:text-[#5eead4]">
                        {msg.lang === 'bn'
                          ? msg.bookingStep === 'city-and-problem'
                            ? '২) আপনার সমস্যা বেছে নিন:'
                            : 'আপনার সমস্যা বেছে নিন:'
                          : msg.bookingStep === 'city-and-problem'
                          ? '2) Select your health problem:'
                          : 'Select your health problem:'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.problemOptions.map((prob) => (
                          <button
                            key={prob}
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              sendMessage(prob, {
                                draftOverride: { ...(bookingDraft ?? {}), active: true },
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#edf9f7] dark:bg-[#102c30] border border-[#b9e6df] dark:border-teal-800 hover:border-[#0d9488] text-[#0f766e] dark:text-[#5eead4] text-[11.5px] font-semibold cursor-pointer"
                          >
                            <Stethoscope className="w-3 h-3" />
                            {prob}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Step 3: Online Video vs In-Person Mode Buttons */}
                {msg.bookingStep === 'mode' && msg.modeOptions && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.modeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          sendMessage(opt.label, {
                            draftOverride: { ...(bookingDraft ?? {}), active: true, mode: opt.value },
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          opt.value === 'Online Video'
                            ? 'bg-[#0284c7] hover:bg-[#0369a1] text-white'
                            : 'bg-[#0f766e] hover:bg-[#115e59] text-white'
                        }`}
                      >
                        {opt.value === 'Online Video' ? (
                          <Video className="w-3.5 h-3.5" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5" />
                        )}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Step 4: Clickable Time Slot Buttons */}
                {msg.bookingStep === 'time' && msg.slotOptions && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.slotOptions.map((slot) => (
                      <button
                        key={slot.label}
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          sendMessage(`${slot.time}`, {
                            draftOverride: {
                              ...(bookingDraft ?? {}),
                              active: true,
                              date: slot.date,
                              time: slot.time,
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#0d9488]/60 hover:bg-[#0d9488] hover:text-white text-[11.5px] font-bold text-[#0f766e] dark:text-[#5eead4] cursor-pointer transition-colors tabular-nums"
                      >
                        <Clock className="w-3 h-3" />
                        {slot.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Step 5: Booked Appointment Receipt Card (Matches user's reference!) */}
                {msg.bookedAppointment && (
                  <div className="space-y-2.5 pt-1">
                    <AppointmentReceiptCard
                      appointment={msg.bookedAppointment}
                      compact={compact}
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {msg.bookedAppointment.paymentStatus !== 'Paid' && countdown && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {msg.lang === 'bn'
                            ? `২ ঘণ্টার মধ্যে পেমেন্ট না করলে অটো বাতিল · ${countdown.label}`
                            : `Auto-cancels if unpaid in 2h · ${countdown.label}`}
                        </span>
                      )}
                      {onPayAppointment && msg.bookedAppointment.paymentStatus !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => onPayAppointment(msg.bookedAppointment!)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold cursor-pointer"
                        >
                          Pay Now
                        </button>
                      )}
                      {onNavigate && (
                        <button
                          type="button"
                          onClick={() => onNavigate('patient')}
                          className="px-3 py-1.5 rounded-xl border border-[#dce7f4] dark:border-slate-700 bg-white dark:bg-[#0f1b2e] text-[#124d8c] dark:text-[#60a5fa] text-xs font-bold cursor-pointer"
                        >
                          Portal
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Vitals Summary Card */}
                {msg.vitalsSummary && (
                  <div className="rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0b1f3a] dark:text-white">
                        <HeartPulse className="w-3.5 h-3.5 text-[#0d9488]" />
                        {msg.lang === 'bn' ? 'স্বাস্থ্য ট্রেন্ড বিশ্লেষণ' : 'Vitals Trend Summary'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          msg.vitalsSummary.overall === 'improving'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : msg.vitalsSummary.overall === 'needs-attention'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                        }`}
                      >
                        {msg.vitalsSummary.overall === 'improving'
                          ? msg.lang === 'bn'
                            ? 'ভালোর দিকে যাচ্ছে'
                            : 'Improving'
                          : msg.vitalsSummary.overall === 'needs-attention'
                          ? msg.lang === 'bn'
                            ? 'সতর্কতা প্রয়োজন'
                            : 'Needs Attention'
                          : msg.lang === 'bn'
                          ? 'স্থিতিশীল'
                          : 'Stable'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {msg.vitalsSummary.metrics.map((m) => (
                        <div
                          key={m.key}
                          className="rounded-lg bg-[#f4f8fc] dark:bg-[#0b1629] px-2.5 py-1.5 text-[11px]"
                        >
                          <p className="text-[#5c728f] dark:text-slate-400">{m.label}</p>
                          <p className="font-bold text-[#0b1f3a] dark:text-white tabular-nums">
                            {m.value} <span className="font-normal">{m.unit}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Login Prompt when unauthenticated user completes booking steps */}
                {msg.requiresAuth && onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#124d8c] hover:bg-[#0d3b6e] text-white text-xs font-semibold cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {msg.lang === 'bn' ? 'Patient Account এ লগইন করুন' : 'Sign In to Book'}
                  </button>
                )}

                {/* Recommended Doctors (with Online & Offline timings + guided Select button!) */}
                {msg.recommendedDoctors &&
                  msg.recommendedDoctors.length > 0 &&
                  !msg.bookedAppointment &&
                  msg.bookingStep !== 'mode' &&
                  msg.bookingStep !== 'time' && (
                    <div className="space-y-2 pt-1">
                      {msg.recommendedDoctors.slice(0, compact ? 3 : 4).map((doc) => {
                        const times = getDoctorTimeSummary(doc);
                        return (
                          <div
                            key={doc.id}
                            className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 rounded-xl p-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <DoctorAvatar src={doc.avatar} name={doc.name} size="sm" />
                              <div className="min-w-0">
                                <p className="font-bold text-[12.5px] text-[#0b1f3a] dark:text-white truncate">
                                  {doc.name}
                                </p>
                                <p className="text-[10.5px] text-[#556b88] dark:text-slate-400 truncate">
                                  {doc.specialty} · {doc.city} · ৳{doc.fee.toLocaleString()}
                                </p>
                                <p className="text-[10px] text-[#0f766e] dark:text-[#5eead4] truncate">
                                  Online: {times.online} · Offline: {times.offline}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => {
                                if (!isAuthenticated && onNavigate) {
                                  const toastLang = msg.lang ?? selectedLang;
                                  showToast(
                                    toastLang === 'bn'
                                      ? 'অ্যাপয়েন্টমেন্ট বুক করতে আগে লগইন করুন।'
                                      : 'Please log in to book an appointment.',
                                    'info'
                                  );
                                  onNavigate('login');
                                  return;
                                }
                                sendMessage(doc.name, {
                                  draftOverride: {
                                    active: true,
                                    city: doc.city,
                                    departmentId: doc.departmentId,
                                    doctorId: doc.id,
                                  },
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#124d8c] hover:bg-[#0d3b6e] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                            >
                              {msg.lang === 'bn' ? 'বাছাই' : 'Select'}
                            </button>
                          </div>
                        );
                      })}
                      {msg.departmentId && onSelectDepartment && !compact && (
                        <button
                          type="button"
                          onClick={() => onSelectDepartment(msg.departmentId!)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#124d8c] dark:text-[#60a5fa] hover:underline cursor-pointer"
                        >
                          <Stethoscope className="w-3.5 h-3.5" />
                          {msg.lang === 'bn'
                            ? `${msg.departmentName || 'বিভাগ'} দেখুন`
                            : `Explore ${msg.departmentName || 'Department'}`}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0d9488] px-1">
            <Loader2 className="w-4 h-4 animate-spin" />
            {selectedLang === 'bn' ? 'অপেক্ষা করুন...' : 'Thinking...'}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Language Toggle, Quick Prompts & Voice/Text Bar */}
      <div
        className={`border-t border-[#e5edf7] dark:border-slate-800 bg-[#f9fcff] dark:bg-[#0b1629] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center rounded-lg border border-[#d6e4f4] dark:border-slate-700 bg-white dark:bg-[#0f1b2e] p-0.5 text-[11px] font-bold">
            {(
              [
                { id: 'bn', label: 'বাংলা', activeCls: 'bg-[#0d9488] text-white' },
                { id: 'en', label: 'EN', activeCls: 'bg-[#124d8c] text-white' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleLanguageChange(opt.id)}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  selectedLang === opt.id
                    ? opt.activeCls
                    : 'text-[#4c6482] dark:text-slate-300 hover:text-[#0b1f3a]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-[10.5px] font-medium text-[#647a98] dark:text-slate-400">
            {listening ? 'Listening...' : 'Voice reply only on mic'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(compact ? quickPrompts.slice(0, 2) : quickPrompts).map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(prompt)}
              className="px-2.5 py-1 rounded-full border border-[#d6e4f4] dark:border-slate-700 bg-white dark:bg-[#0f1b2e] text-[11px] font-medium text-[#334b6b] dark:text-slate-300 hover:border-[#0d9488] hover:text-[#0d9488] cursor-pointer text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input, { fromVoice: false });
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={listening ? 'Stop voice recording' : 'Start voice recording'}
            className={`shrink-0 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
              compact ? 'w-9 h-9' : 'w-11 h-11'
            } ${
              listening
                ? 'bg-rose-600 text-white animate-pulse shadow-md'
                : 'bg-[#eaf5f4] dark:bg-[#133036] text-[#0d9488] dark:text-[#2dd4bf] hover:bg-[#d5efec]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder={
              listening
                ? selectedLang === 'bn'
                  ? 'শুনছি... কথা বলুন'
                  : 'Listening... speak now'
                : selectedLang === 'bn'
                ? 'বাংলায় লিখুন বা মাইকে বলুন...'
                : 'Type in English or tap mic...'
            }
            className={`flex-1 min-w-0 rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488] ${
              compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
            }`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:brightness-105 disabled:opacity-50 text-white font-semibold shrink-0 cursor-pointer ${
              compact ? 'w-9 h-9' : 'px-4 py-3 text-sm'
            }`}
          >
            <Send className="w-4 h-4" />
            {!compact && <span>Send</span>}
          </button>
        </form>
      </div>
    </div>
  );
}
