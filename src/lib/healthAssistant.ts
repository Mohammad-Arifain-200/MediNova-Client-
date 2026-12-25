import type { Prescription } from '../types/telehealth';

export type AssistantLang = 'bn' | 'en';

const BANGLISH_REGEX =
  /\b(ami|amar|amake|amader|tumi|tomar|apni|apnar|koro|korun|korte|korbo|korchi|kortesi|chai|chacchi|lagbe|dorkar|daktar|doctor\s+dekhate|dekhabo|dekhate|dekhben|ache|ase|nai|nei|hobe|hoy|hoise|hoyeche|kore|dao|din|den|kemon|kothay|kobe|kokhon|keno|ki|kisu|kichu|boro|choto|bhalo|valo|kharap|khub|onek|ektu|ekta|ekti|akta|shomossa|somossa|betha|byatha|jor|jwar|kashi|sordi|thanda|matha|gola|pet|buk|buke|hatu|komor|chulkani|chokh|daat|dat|diner|din|aaj|aj|ajke|kal|kalke|agamikal|porshu|sokal|sokale|dupur|dupure|bikal|bikale|bikel|shondha|sondha|rat|rate|raat|ekhon|jekono|taratari|taka|takar|koto|dite|parbo|parchi|parina|parbona|bujhi|bujhlam|bolo|bolen|bolun|bolbo|bolsi|bolchi|bujhina|thako|thaki|thaken|bari|basha|basa|bazar|asole|sheta|seta|eita|eta|oita|ota|ei|oi|kintu|ar|ebong|ba|jodi|tobe|tahole|kotha|shunbo|shunte|khabar|khao|khete|osudh|oshudh|medicine\s+khabo|presar|suger|diabetis|gastrik|serial|boking|bok|bokking|batil)\b/i;

const ENGLISH_INTENT_REGEX =
  /\b(the|is|are|was|were|have|has|had|can|could|would|should|will|want|need|please|hello|hi|hey|good|morning|afternoon|evening|night|today|tomorrow|yesterday|book|booking|appointment|appoinment|apointment|apoinment|schedule|slot|serial|reserve|doctor|specialist|physician|hospital|clinic|online|offline|video|person|chamber|fever|cough|cold|pain|chest|headache|migraine|stomach|skin|rash|itch|allergy|child|baby|kidney|liver|heart|pressure|blood|sugar|diabetes|thyroid|tooth|dental|eye|vision|ear|throat|bone|joint|knee|back|sleep|anxiety|stress|depression|mental|pregnant|pregnancy|period|medicine|prescription|symptom|symptoms|check|trend|vitals|help|what|which|when|where|how|why|who|yes|no|okay|ok|thanks|thank|cancel|stop|earliest|available|any|anytime|now|asap|time|date|city|problem|concern|feeling|feel|suffering|days|week|hours|pay|payment|refund|for|with|from|about|my|me|i'm|i\s+am|i\s+have|i\s+want|i\s+need|see\s+a)\b/i;

export function detectLanguage(text: string, fallback: AssistantLang = 'en'): AssistantLang {
  const cleaned = (text || '').trim();
  if (!cleaned) return fallback;
  // Bangla Unicode script always selects Bangla
  if (/[\u0980-\u09FF]/.test(cleaned)) return 'bn';
  // Romanized Banglish keywords strongly indicate Bangla reply
  if (BANGLISH_REGEX.test(cleaned)) return 'bn';
  // Clear English wording switches smoothly to English
  if (ENGLISH_INTENT_REGEX.test(cleaned)) return 'en';
  // Short/ambiguous inputs (e.g. city names, doctor names, "5:00 PM") keep conversation language
  return fallback;
}

export function sanitizeWhatsappPhone(phone?: string): string {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  if (digits.length === 10) return `880${digits}`;
  return digits;
}

export function buildWhatsappUrl(phone: string | undefined, message: string): string {
  const cleaned = sanitizeWhatsappPhone(phone);
  const encoded = encodeURIComponent(message);
  return cleaned ? `https://wa.me/${cleaned}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildMailtoUrl(email: string | undefined, subject: string, body: string): string {
  const addr = encodeURIComponent((email || '').trim());
  return `mailto:${addr}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export interface MedicineScheduleSlot {
  period: 'Morning' | 'Afternoon' | 'Night';
  labelEn: string;
  labelBn: string;
  time: string;
  items: { name: string; dosage: string; note: string }[];
}

export function extractMedicineSchedule(prescriptions: Prescription[]): MedicineScheduleSlot[] {
  const morning: MedicineScheduleSlot['items'] = [];
  const afternoon: MedicineScheduleSlot['items'] = [];
  const night: MedicineScheduleSlot['items'] = [];

  for (const rx of prescriptions) {
    for (const med of rx.medications || []) {
      const text = `${med.dosage} ${med.note}`.toLowerCase();
      const item = { name: med.name, dosage: med.dosage, note: med.note || '' };
      let assigned = false;

      if (text.includes('morning') || text.includes('breakfast') || text.includes('সকাল')) {
        morning.push(item);
        assigned = true;
      }
      if (text.includes('lunch') || text.includes('afternoon') || text.includes('noon') || text.includes('দুপুর') || text.includes('বিকাল')) {
        afternoon.push(item);
        assigned = true;
      }
      if (text.includes('night') || text.includes('dinner') || text.includes('bedtime') || text.includes('রাত')) {
        night.push(item);
        assigned = true;
      }
      if (text.includes('twice') || text.includes('2 times') || text.includes('2x')) {
        if (!morning.some((x) => x.name === item.name)) morning.push(item);
        if (!night.some((x) => x.name === item.name)) night.push(item);
        assigned = true;
      }
      if (text.includes('three') || text.includes('3 times') || text.includes('3x') || text.includes('tid')) {
        if (!morning.some((x) => x.name === item.name)) morning.push(item);
        if (!afternoon.some((x) => x.name === item.name)) afternoon.push(item);
        if (!night.some((x) => x.name === item.name)) night.push(item);
        assigned = true;
      }
      if (!assigned) {
        morning.push(item);
      }
    }
  }

  return [
    { period: 'Morning', labelEn: 'Morning', labelBn: 'সকাল', time: '8:00 AM', items: morning },
    { period: 'Afternoon', labelEn: 'Afternoon', labelBn: 'দুপুর / বিকেল', time: '2:00 PM', items: afternoon },
    { period: 'Night', labelEn: 'Night', labelBn: 'রাত', time: '9:00 PM', items: night },
  ];
}

export function buildMedicineReminderText(
  patientName: string,
  slots: MedicineScheduleSlot[],
  lang: AssistantLang = 'bn'
): string {
  const activeSlots = slots.filter((s) => s.items.length > 0);
  if (lang === 'bn') {
    const lines = [
      `MediNova দৈনিক ওষুধ রিমাইন্ডার`,
      `রোগীর নাম: ${patientName}`,
      '',
      ...activeSlots.map(
        (s) =>
          `${s.labelBn} (${s.time}):\n${s.items
            .map((i) => `- ${i.name} (${i.dosage})`)
            .join('\n')}`
      ),
      '',
      `সময়মতো ওষুধ গ্রহণ করুন এবং সুস্থ থাকুন।`,
    ];
    return lines.join('\n');
  }
  const lines = [
    `MediNova Daily Medicine Reminder`,
    `Patient: ${patientName}`,
    '',
    ...activeSlots.map(
      (s) =>
        `${s.labelEn} (${s.time}):\n${s.items
          .map((i) => `- ${i.name} (${i.dosage})`)
          .join('\n')}`
    ),
    '',
    `Please take your prescribed doses on time.`,
  ];
  return lines.join('\n');
}

export function buildAppointmentWhatsappText(params: {
  patientName: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  date: string;
  time: string;
  mode: string;
  fee: number;
  tokenNumber: string;
  deadlineLabel: string;
  lang: AssistantLang;
}): string {
  const isOnline = params.mode.toLowerCase().includes('online');
  if (params.lang === 'bn') {
    return [
      `MediNova অ্যাপয়েন্টমেন্ট নিশ্চিতকরণ`,
      `নাম: ${params.patientName}`,
      `বুকিং আইডি: ${params.tokenNumber}`,
      `ডাক্তার: ${params.doctorName} (${params.specialty})`,
      `চেম্বার: ${params.hospital}`,
      `তারিখ ও সময়: ${params.date}, ${params.time} (${params.mode})`,
      `ফি: ৳${params.fee.toLocaleString()}`,
      '',
      isOnline
        ? `গুরুত্বপূর্ণ: AI দিয়ে বুক করা অ্যাপয়েন্টমেন্টের জন্য ২ ঘণ্টার মধ্যে (${params.deadlineLabel} এর আগে) পেমেন্ট সম্পন্ন করুন, তা না হলে অ্যাপয়েন্টমেন্টটি অটোমেটিকভাবে বাতিল (Auto-Cancelled) হয়ে যাবে। কোনো কারণে ডাক্তার দেখাতে মিস করলে ৬০% টাকা রিফান্ড পাবেন।`
        : `অফলাইন অ্যাপয়েন্টমেন্ট: ২ ঘণ্টার মধ্যে (${params.deadlineLabel} এর আগে) পেমেন্ট সম্পন্ন করুন, তা না হলে বুকিংটি অটো বাতিল হয়ে যাবে। পেমেন্ট করার পরও বাতিল করা যাবে এবং মিস করলে ৬০% টাকা রিফান্ড পাবেন।`,
    ].join('\n');
  }
  return [
    `MediNova Appointment Confirmation`,
    `Patient: ${params.patientName}`,
    `Booking ID: ${params.tokenNumber}`,
    `Doctor: ${params.doctorName} (${params.specialty})`,
    `Chamber: ${params.hospital}`,
    `Date & Time: ${params.date}, ${params.time} (${params.mode})`,
    `Fee: BDT ${params.fee.toLocaleString()}`,
    '',
    isOnline
      ? `Important: Please complete payment within 2 hours (before ${params.deadlineLabel}), otherwise your appointment will be automatically cancelled. If you miss the visit, you can claim a 60% refund.`
      : `Important: Please complete payment within 2 hours (before ${params.deadlineLabel}), otherwise this booking hold will be automatically cancelled. You may cancel after payment, and missed visits qualify for a 60% refund.`,
  ].join('\n');
}

export function buildSingleDoseReminderText(
  patientName: string,
  slot: MedicineScheduleSlot,
  lang: AssistantLang = 'bn'
): string {
  const medLines =
    slot.items.length > 0
      ? slot.items.map((i) => `• ${i.name} — ${i.dosage}${i.note ? ` (${i.note})` : ''}`).join('\n')
      : lang === 'bn'
      ? '• কোনো ওষুধ নির্ধারিত নেই'
      : '• No medicines scheduled';
  if (lang === 'bn') {
    return `MediNova AI ওষুধ রিমাইন্ডার\nরোগী: ${patientName}\nসময়: ${slot.labelBn} (${slot.time})\n\n${medLines}\n\nসময়মতো ওষুধ গ্রহণ করুন এবং সুস্থ থাকুন।`;
  }
  return `MediNova AI Medicine Alert\nPatient: ${patientName}\nSchedule: ${slot.labelEn} (${slot.time})\n\n${medLines}\n\nPlease take your prescribed dose on time.`;
}

// Browser Speech-to-Text helper (Web Speech API)
export function isVoiceSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((ev: {
        resultIndex: number;
        results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function createVoiceRecognizer(
  lang: AssistantLang,
  onResult: (transcript: string) => void,
  onEnd: () => void,
  onError: (message: string) => void,
  onInterim?: (transcript: string) => void
): { start: () => Promise<void>; stop: () => void } | null {
  if (!isVoiceSupported()) return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  let activeRec: SpeechRecognitionLike | null = null;
  let finalTranscript = '';
  let lastInterim = '';
  let stoppedManually = false;
  let deliveredResult = false;
  let retriedFallback = false;

  const startRecognition = (recLang: string) => {
    const rec = new Ctor();
    activeRec = rec;
    rec.lang = recLang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const chunk = res?.[0]?.transcript || '';
        if (res?.isFinal) {
          finalTranscript += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      lastInterim = interim.trim();
      const combined = `${finalTranscript}${interim}`.trim();
      if (combined && onInterim) {
        onInterim(combined);
      }
    };

    rec.onerror = (ev) => {
      const code = ev.error || '';
      if (code === 'language-not-supported' && recLang === 'bn-BD' && !retriedFallback) {
        retriedFallback = true;
        try {
          rec.abort();
        } catch {
          // ignore
        }
        startRecognition('en-US');
        return;
      }
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        onError('Microphone access was blocked. Please allow mic permission in your browser settings.');
      } else if (code === 'audio-capture') {
        onError('No working microphone was found. Please check your device mic.');
      } else if (code === 'network') {
        onError('Voice recognition needs an active internet connection. Please try again.');
      } else if (code === 'no-speech') {
        onError(lang === 'bn' ? 'কোনো কথা শোনা যায়নি। আবার মাইকে ক্লিক করে বলুন।' : 'No speech detected. Tap the mic and speak clearly.');
      } else if (code !== 'aborted') {
        onError('Could not capture voice clearly. Please try again.');
      }
    };

    rec.onend = () => {
      if (retriedFallback && activeRec !== rec) return;
      const text = (finalTranscript.trim() || lastInterim.trim()).trim();
      if (text && !deliveredResult) {
        deliveredResult = true;
        onResult(text);
      } else if (!stoppedManually && !deliveredResult && onInterim) {
        onInterim('');
      }
      onEnd();
    };

    rec.start();
  };

  return {
    start: async () => {
      finalTranscript = '';
      lastInterim = '';
      stoppedManually = false;
      deliveredResult = false;
      retriedFallback = false;

      // Prompt browser mic permission first so iframes & Chromium grant access reliably
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((track) => track.stop());
        } catch {
          onError('Microphone permission is required. Please allow microphone access and try again.');
          onEnd();
          return;
        }
      }

      try {
        startRecognition(lang === 'bn' ? 'bn-BD' : 'en-US');
      } catch {
        onError('Unable to start microphone right now. Please try again.');
        onEnd();
      }
    },
    stop: () => {
      stoppedManually = true;
      try {
        activeRec?.stop();
      } catch {
        // ignore
      }
    },
  };
}

export function speakReply(text: string, lang: AssistantLang): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function formatCountdown(deadlineIso?: string): { expired: boolean; label: string } | null {
  if (!deadlineIso) return null;
  const diff = Date.parse(deadlineIso) - Date.now();
  if (!Number.isFinite(diff)) return null;
  if (diff <= 0) return { expired: true, label: 'Expired' };
  const totalMins = Math.ceil(diff / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return {
    expired: false,
    label: hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`,
  };
}
