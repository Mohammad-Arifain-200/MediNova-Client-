import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Headphones,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CITIES,
  DEPARTMENTS,
  DOCTORS,
  POPULAR_SEARCHES,
  TESTIMONIALS,
  TRIAGE_RULES,
} from '../data/mockData';
import { AppRoute, ConsultationMode, Department, Doctor } from '../types/telehealth';
import { DepartmentIcon } from './DepartmentIcon';
import { DoctorAvatar } from './DoctorAvatar';

interface HomeViewProps {
  doctors?: Doctor[];
  departments?: Department[];
  onNavigate: (route: AppRoute) => void;
  onSearch: (query: string, city: string, mode?: 'all' | ConsultationMode) => void;
  onSelectDepartment: (departmentId: string) => void;
  onBookDoctor: (doctor: Doctor) => void;
  savedDoctorIds: string[];
  onToggleSave: (doctorId: string) => void;
}

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Find Doctor',
    description: 'Search BMDC-verified specialists by department, condition, clinic, or city.',
    cue: 'Smart search & AI triage',
    icon: Search,
  },
  {
    num: '02',
    title: 'Pick Slot',
    description: 'Compare guaranteed Online Video and In-Person chamber timings in real time.',
    cue: 'Video or chamber visit',
    icon: Calendar,
  },
  {
    num: '03',
    title: 'Instant Payment',
    description: 'Inspect transparent upfront fees in BDT with zero hidden platform charges.',
    cue: 'Transparent ৳ pricing',
    icon: CreditCard,
  },
  {
    num: '04',
    title: 'Get Consultation',
    description: 'Meet your specialist online or in clinic and receive your digital prescription.',
    cue: 'Digital Rx included',
    icon: Video,
  },
];

type HeroCardTab = 'live' | 'triage' | 'trust';

export function HomeView({
  doctors,
  departments,
  onNavigate,
  onSearch,
  onSelectDepartment,
  onBookDoctor,
  savedDoctorIds,
  onToggleSave,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [slotMode, setSlotMode] = useState<'all' | ConsultationMode>('all');
  const [activeTab, setActiveTab] = useState<HeroCardTab>('live');
  const [doctorIndex, setDoctorIndex] = useState(0);
  const [selectedTriageId, setSelectedTriageId] = useState(TRIAGE_RULES[0].id);
  const [triageInput, setTriageInput] = useState('');
  const [submittedQuestion, setSubmittedQuestion] = useState('');
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [isFeedbackPaused, setIsFeedbackPaused] = useState(false);

  const activeDoctors = doctors && doctors.length > 0 ? doctors : DOCTORS;
  const activeDepartments = departments && departments.length > 0 ? departments : DEPARTMENTS;
  const safeIndex = doctorIndex % activeDoctors.length;
  const featuredDoctor = activeDoctors[safeIndex];
  const activeTriage = TRIAGE_RULES.find((t) => t.id === selectedTriageId) ?? TRIAGE_RULES[0];
  const triageDoctor =
    activeDoctors.find((d) => d.departmentId === activeTriage.departmentId) ?? activeDoctors[0];

  useEffect(() => {
    if (isFeedbackPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setTestimonialIndex((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isFeedbackPaused]);

  const matchCustomTriage = (question: string) => {
    const q = question.toLowerCase();
    const banglishMap: Record<string, string[]> = {
      chest: ['buk', 'buke', 'hrid', 'heart'],
      skin: ['chulkani', 'chul', 'brono', 'dag', 'twok', 'gash'],
      child: ['baccha', 'shishu', 'baby', 'chele', 'meye'],
      neuro: ['matha', 'ghum', 'chokh', 'jhinjhin', 'head'],
      joint: ['komor', 'hatu', 'hathu', 'har', 'bytha', 'betha', 'pain'],
      fever: ['jor', 'kashi', 'shordi', 'pet', 'gastric', 'gas', 'durb', 'weak'],
    };

    const matched = TRIAGE_RULES.find((rule) => {
      if (rule.keywords.some((kw) => q.includes(kw))) return true;
      const aliases = banglishMap[rule.id] ?? [];
      return aliases.some((alias) => q.includes(alias));
    });

    return matched ?? TRIAGE_RULES.find((r) => r.id === 'fever') ?? TRIAGE_RULES[0];
  };

  const handleTriageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = triageInput.trim();
    if (!trimmed) return;
    const matched = matchCustomTriage(trimmed);
    setSelectedTriageId(matched.id);
    setSubmittedQuestion(trimmed);
    setTriageInput('');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery.trim(), cityQuery.trim(), slotMode);
  };

  const handlePopularClick = (item: (typeof POPULAR_SEARCHES)[number]) => {
    if (item.type === 'city') {
      onSearch('', item.label, slotMode);
    } else {
      onSearch(item.label, '', slotMode);
    }
  };

  return (
    <div>
      {/* 1. Sunlit Clinic Telehealth Hero Section */}
      <section className="relative overflow-hidden bg-[#eef3f6] dark:bg-[#071324]">
        {/* Full-bleed clinic photograph (desktop) */}
        <div className="hidden lg:block absolute inset-0 pointer-events-none">
          <img
            src="/images/hero_clinic_doctor_1797789989335.jpg"
            alt="Smiling MediNova doctor holding a tablet inside a bright modern clinic"
            className="w-full h-full object-cover object-[20%_22%] transition-[filter] duration-500 dark:brightness-[0.86] dark:contrast-[1.08] dark:saturate-[1.06]"
          />
          {/* Light mode soft right vignette */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-white/62 dark:hidden" />
          {/* Dark mode clean edge contrast (keeps doctor photo sharp & crisp) */}
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-r from-transparent via-[#071324]/18 to-[#061020]/78" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/55 to-transparent dark:from-[#060e1b]/82 dark:via-[#060e1b]/28 dark:to-transparent" />
        </div>

        {/* Mobile/Tablet hero portrait banner */}
        <div className="lg:hidden relative w-full h-[270px] sm:h-[340px] overflow-hidden bg-[#dce8ee] dark:bg-[#071324]">
          <img
            src="/images/hero_clinic_doctor_1797789989335.jpg"
            alt="Smiling MediNova doctor holding a tablet inside a bright modern clinic"
            className="w-full h-full object-cover object-[22%_18%] transition-[filter] duration-500 dark:brightness-[0.88] dark:contrast-[1.07] dark:saturate-[1.05]"
          />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#060f1e]/42" />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#eef3f6] dark:from-[#071324] to-transparent" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pb-14 lg:pt-12 lg:pb-14 lg:min-h-[580px] xl:min-h-[620px] flex flex-col justify-end">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
            {/* Left Open Space + Bottom-Left Frosted Trust Bar */}
            <div className="lg:col-span-6 xl:col-span-7 flex flex-col justify-end order-2 lg:order-1">
              <h1 className="sr-only">MediNova — Book Verified Doctors Online or In-Clinic</h1>
              <div className="bg-white/88 dark:bg-[#0f1b2e]/90 backdrop-blur-xl border border-white/95 dark:border-slate-700/80 rounded-2xl px-4 sm:px-6 py-4 shadow-[0_18px_42px_-16px_rgba(11,31,58,0.22)] grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-[#d7e5ee] dark:divide-slate-700/80 max-w-[560px]">
                <div className="flex items-center gap-3 sm:pr-5">
                  <div className="w-9 h-9 rounded-full bg-[#e3f7f9] dark:bg-[#123740] text-[#0891b2] dark:text-[#2dd4bf] flex items-center justify-center shrink-0">
                    <Users className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-[19px] font-extrabold text-[#0b1f3a] dark:text-white leading-tight tabular-nums">
                      10,000+
                    </p>
                    <p className="text-[11.5px] font-medium text-[#47627f] dark:text-slate-300 truncate">
                      Happy Patients
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:px-5">
                  <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center shrink-0">
                    <Star className="w-4.5 h-4.5 fill-amber-400 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-[19px] font-extrabold text-[#0b1f3a] dark:text-white leading-tight tabular-nums">
                      98.4%
                    </p>
                    <p className="text-[11.5px] font-medium text-[#47627f] dark:text-slate-300 truncate">
                      Satisfaction Rate
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:pl-5">
                  <div className="w-9 h-9 rounded-full bg-[#e3f7f9] dark:bg-[#123740] text-[#0284c7] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
                    <Headphones className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-[19px] font-extrabold text-[#0b1f3a] dark:text-white leading-tight tabular-nums">
                      24/7
                    </p>
                    <p className="text-[11.5px] font-medium text-[#47627f] dark:text-slate-300 truncate">
                      Care Support
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Patient Care Suite Glass Card */}
            <div className="lg:col-span-6 xl:col-span-5 order-1 lg:order-2 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/92 dark:bg-[#0f1b2e]/92 backdrop-blur-md border border-white dark:border-slate-700 shadow-[0_8px_22px_-10px_rgba(11,31,58,0.18)] text-[12.5px] font-semibold text-[#0b1f3a] dark:text-slate-100">
                <Sparkles className="w-3.5 h-3.5 text-[#0d9488] dark:text-[#2dd4bf]" />
                <span>Patient Care Suite</span>
              </div>

              <div className="bg-white/88 dark:bg-[#0f1b2e]/94 backdrop-blur-xl border border-white/95 dark:border-slate-700/80 rounded-[26px] p-5 sm:p-6 shadow-[0_26px_64px_-22px_rgba(11,31,58,0.26)] space-y-4">
                {/* Segmented Tabs */}
                <div className="grid grid-cols-3 p-1 rounded-full bg-[#e6eef5]/90 dark:bg-[#0b1629] border border-[#dce6f0] dark:border-slate-800 gap-1">
                  {(
                    [
                      { id: 'live', label: 'Live Doctors', icon: 'dot' as const },
                      { id: 'triage', label: 'Quick AI Triage', icon: 'sparkle' as const },
                      { id: 'trust', label: 'Trust Metrics', icon: 'none' as const },
                    ] as const
                  ).map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-2 px-2 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#1a2b46] text-[#0b1f3a] dark:text-white shadow-[0_4px_12px_-4px_rgba(11,31,58,0.16)]'
                            : 'text-[#4c617d] dark:text-slate-400 hover:text-[#0b1f3a] dark:hover:text-white'
                        }`}
                      >
                        {tab.icon === 'dot' && (
                          <span className="w-2 h-2 rounded-full bg-[#10b981] shrink-0" aria-hidden="true" />
                        )}
                        {tab.icon === 'sparkle' && (
                          <Sparkles className="w-3.5 h-3.5 text-[#0284c7] shrink-0" aria-hidden="true" />
                        )}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Panel */}
                {activeTab === 'live' && (
                  <div className="rounded-2xl border border-[#e3ebf4] dark:border-slate-700/80 bg-white/95 dark:bg-[#0b1629] p-4 space-y-4">
                    <div className="flex items-center gap-4">
                      <DoctorAvatar src={featuredDoctor.avatar} name={featuredDoctor.name} size="lg" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <h2 className="font-display text-[19px] font-extrabold text-[#0b1f3a] dark:text-white truncate leading-snug">
                          {featuredDoctor.name}
                        </h2>
                        <p className="text-[13px] text-[#556b88] dark:text-slate-400 truncate">
                          {featuredDoctor.specialty} · {featuredDoctor.city}, Bangladesh
                        </p>
                        <div className="flex items-center gap-1.5 text-[12.5px] tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                          <span className="font-bold text-[#0b1f3a] dark:text-white">
                            {featuredDoctor.rating.toFixed(1)}
                          </span>
                          <span className="text-[#647b99] dark:text-slate-400">
                            ({featuredDoctor.reviewCount.toLocaleString()}+ verified reviews)
                          </span>
                        </div>
                        <p className="text-[17px] font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] tabular-nums pt-0.5">
                          ৳{featuredDoctor.fee.toLocaleString()}{' '}
                          <span className="text-[13px] font-medium text-[#556b88] dark:text-slate-400">
                            / visit
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setDoctorIndex(
                              (prev) => (prev - 1 + activeDoctors.length) % activeDoctors.length
                            )
                          }
                          aria-label="Previous doctor"
                          className="w-8 h-8 rounded-full border border-[#d6e4f4] dark:border-slate-700 bg-white dark:bg-[#0f1b2e] text-[#334b6b] dark:text-slate-200 hover:border-[#0284c7] hover:text-[#0284c7] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDoctorIndex((prev) => (prev + 1) % activeDoctors.length)
                          }
                          aria-label="Next doctor"
                          className="w-8 h-8 rounded-full border border-[#d6e4f4] dark:border-slate-700 bg-white dark:bg-[#0f1b2e] text-[#334b6b] dark:text-slate-200 hover:border-[#0284c7] hover:text-[#0284c7] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                          Available · {featuredDoctor.nextAvailable}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onBookDoctor(featuredDoctor)}
                        className="inline-flex items-center gap-1.5 px-4.5 py-2.5 rounded-full bg-[#1565f5] hover:bg-[#0f52d1] text-white text-[13.5px] font-semibold shadow-[0_10px_24px_-8px_rgba(21,101,245,0.6)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Book Slot
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'triage' && (
                  <div className="rounded-2xl border border-[#e3ebf4] dark:border-slate-700/80 bg-white/95 dark:bg-[#0b1629] p-4 space-y-3">
                    <form onSubmit={handleTriageSubmit} className="flex items-center gap-2">
                      <div className="flex-1 flex items-center gap-2 rounded-xl bg-[#f4f8fe] dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-700 px-3 py-2 focus-within:border-[#1565f5]">
                        <Sparkles className="w-3.5 h-3.5 text-[#0d9488] shrink-0" />
                        <input
                          type="text"
                          value={triageInput}
                          onChange={(e) => setTriageInput(e.target.value)}
                          placeholder="Type your symptom or question..."
                          aria-label="Ask Quick AI Triage a question"
                          className="w-full bg-transparent text-[12.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#748aa6] dark:placeholder:text-slate-400 focus:outline-none min-w-0"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={!triageInput.trim()}
                        aria-label="Send question"
                        className="w-9 h-9 rounded-xl bg-[#1565f5] hover:bg-[#0f52d1] disabled:opacity-45 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-1.5">
                      {TRIAGE_RULES.slice(0, 4).map((rule) => (
                        <button
                          key={rule.id}
                          type="button"
                          onClick={() => {
                            setSelectedTriageId(rule.id);
                            setSubmittedQuestion('');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium border transition-colors cursor-pointer ${
                            !submittedQuestion && selectedTriageId === rule.id
                              ? 'bg-[#eff5ff] dark:bg-[#1a2b46] border-[#1565f5] text-[#1565f5] dark:text-[#60a5fa]'
                              : 'border-[#e2ebf6] dark:border-slate-700 text-[#4c617d] dark:text-slate-300 hover:border-[#0d9488]'
                          }`}
                        >
                          {rule.symptomLabel}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border border-[#e2ebf6] dark:border-slate-700/80 bg-[#f9fbff] dark:bg-[#0f1b2e] p-3 space-y-1.5">
                      {submittedQuestion && (
                        <div className="flex items-start justify-between gap-2 pb-1 border-b border-[#e5eef9] dark:border-slate-800">
                          <p className="text-[11.5px] text-[#334b6b] dark:text-slate-300 line-clamp-2">
                            <span className="font-bold text-[#0b1f3a] dark:text-white">You asked:</span>{' '}
                            “{submittedQuestion}”
                          </p>
                          <button
                            type="button"
                            onClick={() => setSubmittedQuestion('')}
                            aria-label="Clear custom question"
                            className="text-[#7c90ac] hover:text-[#0b1f3a] dark:hover:text-white shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#1565f5] dark:text-[#60a5fa]">
                          Suggested: {activeTriage.departmentName}
                        </span>
                        <span className="text-[#0d9488] font-medium">{activeTriage.urgency}</span>
                      </div>
                      <p className="text-[12px] text-[#4c617d] dark:text-slate-300 leading-relaxed">
                        {activeTriage.summary}
                      </p>
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate('assistant')}
                          className="text-xs font-semibold text-[#1565f5] dark:text-[#60a5fa] hover:underline cursor-pointer"
                        >
                          Full AI Assistant →
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookDoctor(triageDoctor)}
                          className="px-3 py-1.5 rounded-lg bg-[#1565f5] text-white text-xs font-semibold hover:bg-[#0f52d1] cursor-pointer"
                        >
                          Book {triageDoctor.name.split(' ')[1]}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'trust' && (
                  <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#e3ebf4] dark:border-slate-700/80 bg-white/95 dark:bg-[#0b1629] p-4">
                    <div className="p-2">
                      <p className="font-display text-xl font-extrabold text-[#1565f5] dark:text-[#60a5fa] tabular-nums">
                        10,000+
                      </p>
                      <p className="text-xs text-[#556b88] dark:text-slate-400 mt-0.5">Consultations</p>
                    </div>
                    <div className="p-2">
                      <p className="font-display text-xl font-extrabold text-[#0d9488] dark:text-[#2dd4bf] tabular-nums">
                        98.4%
                      </p>
                      <p className="text-xs text-[#556b88] dark:text-slate-400 mt-0.5">Satisfaction</p>
                    </div>
                    <div className="p-2">
                      <p className="font-display text-xl font-extrabold text-[#0b1f3a] dark:text-white tabular-nums">
                        100%
                      </p>
                      <p className="text-xs text-[#556b88] dark:text-slate-400 mt-0.5">BMDC Verified</p>
                    </div>
                    <div className="p-2">
                      <p className="font-display text-xl font-extrabold text-[#1565f5] dark:text-[#60a5fa] tabular-nums">
                        ৳700+
                      </p>
                      <p className="text-xs text-[#556b88] dark:text-slate-400 mt-0.5">Upfront Fees</p>
                    </div>
                  </div>
                )}

                {/* Bottom Trust Strip inside Glass Card */}
                <div className="rounded-2xl bg-white/78 dark:bg-[#0b1629]/80 border border-[#e3ebf4] dark:border-slate-800 px-4 py-3 grid grid-cols-3 gap-2 text-[11.5px] font-medium text-[#1c3554] dark:text-slate-200">
                  <div className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">100% Secure Video Visits</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">Digital Prescriptions</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">Instant Confirmation</span>
                  </div>
                </div>

                <div className="text-center pt-0.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('specialists')}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#1c3554] dark:text-slate-200 hover:text-[#1565f5] dark:hover:text-[#60a5fa] transition-colors cursor-pointer"
                  >
                    Explore All Doctors
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Browse by Department + Compact Quick Search Bar */}
      <section className="bg-white dark:bg-[#0b1629] pt-10 pb-16 lg:pt-12 lg:pb-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Quick Specialist Search Strip */}
          <div className="bg-[#f5fafd] dark:bg-[#0f1b2e] border border-[#dcebf3] dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 mb-12 space-y-3.5 shadow-[0_8px_28px_-14px_rgba(11,31,58,0.08)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0b1629] border border-[#e0eaf6] dark:border-slate-800 self-start">
                {(
                  [
                    { id: 'all', label: 'All Slots' },
                    { id: 'Online Video', label: 'Online Video' },
                    { id: 'In-Person', label: 'In-Person' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSlotMode(mode.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      slotMode === mode.id
                        ? 'bg-[#e3f7fa] dark:bg-[#143742] text-[#087f8c] dark:text-[#2dd4bf]'
                        : 'text-[#556b88] dark:text-slate-400 hover:text-[#0b1f3a] dark:hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0d9488] dark:text-[#2dd4bf] hover:underline underline-offset-4 cursor-pointer self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Not sure which specialist? Open AI Symptom Guide
              </button>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <div className="sm:col-span-6 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e6f2] dark:border-slate-700 focus-within:border-[#0d9488]">
                <Search className="w-4 h-4 text-[#0d9488] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search specialty, doctor name, or condition..."
                  className="w-full bg-transparent text-[14px] text-[#0b1f3a] dark:text-white placeholder:text-[#788da9] dark:placeholder:text-slate-400 focus:outline-none min-w-0"
                />
              </div>

              <div className="sm:col-span-3 flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e6f2] dark:border-slate-700 focus-within:border-[#0d9488]">
                <MapPin className="w-4 h-4 text-[#0284c7] dark:text-[#60a5fa] shrink-0" />
                <select
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  aria-label="Select city"
                  className="w-full bg-transparent text-[13.5px] text-[#0b1f3a] dark:text-slate-200 focus:outline-none min-w-0"
                >
                  <option value="" className="bg-white dark:bg-[#0f1b2e]">Any City</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c} className="bg-white dark:bg-[#0f1b2e]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:from-[#0f766e] hover:to-[#0369a1] text-white text-[13.5px] font-semibold transition-all whitespace-nowrap cursor-pointer"
              >
                Find Specialists
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#5c7290] dark:text-slate-400">
              <span className="font-semibold text-[#334b6b] dark:text-slate-300">Popular:</span>
              {POPULAR_SEARCHES.slice(0, 6).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handlePopularClick(item)}
                  className="hover:text-[#0d9488] dark:hover:text-[#2dd4bf] underline-offset-4 hover:underline cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div className="space-y-1.5">
              <h2 className="font-display text-[28px] sm:text-[32px] font-extrabold tracking-[-0.025em] text-[#0b1f3a] dark:text-white leading-tight">
                Browse by Department
              </h2>
              <p className="text-[14.5px] text-[#526784] dark:text-slate-400">
                Top clinical specialties — click any department to view verified doctors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#d6e4f4] dark:border-slate-700 text-[13px] font-semibold text-[#0b1f3a] dark:text-slate-200 hover:border-[#0284c7] hover:text-[#0284c7] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              View All ({activeDepartments.length})
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {activeDepartments.slice(0, 6).map((dept) => (
              <button
                key={dept.id}
                type="button"
                onClick={() => onSelectDepartment(dept.id)}
                className="group text-center bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 hover:border-[#0d9488]/60 dark:hover:border-[#2dd4bf]/60 rounded-2xl p-5 transition-all hover:-translate-y-0.5 shadow-[0_4px_20px_-10px_rgba(11,31,58,0.06)] cursor-pointer flex flex-col items-center gap-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[#eef5fc] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] flex items-center justify-center shrink-0 group-hover:bg-gradient-to-br group-hover:from-[#124d8c] group-hover:to-[#0d9488] group-hover:text-white transition-all">
                  <DepartmentIcon iconKey={dept.iconKey} className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h3 className="font-display text-[14.5px] font-bold text-[#0b1f3a] dark:text-white group-hover:text-[#124d8c] dark:group-hover:text-[#2dd4bf] transition-colors truncate">
                    {dept.name}
                  </h3>
                  <p className="text-[12px] text-[#647b99] dark:text-slate-400 tabular-nums">
                    {dept.doctorCount} {dept.doctorCount === 1 ? 'Doctor' : 'Doctors'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Featured Medical Specialists */}
      <section className="bg-[#f4f8fc] dark:bg-[#08111f] py-16 lg:py-20 border-t border-[#e5edf7] dark:border-slate-800/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2.5">
              <span className="inline-block px-3 py-1 rounded-md bg-[#eef5fc] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] text-[11.5px] font-bold">
                Top-Rated Verified Doctors
              </span>
              <h2 className="font-display text-[30px] sm:text-[34px] font-extrabold tracking-[-0.025em] text-[#0b1f3a] dark:text-white leading-tight">
                Featured Medical Specialists
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('specialists')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#d6e4f4] dark:border-slate-700 text-[13.5px] font-semibold text-[#0b1f3a] dark:text-slate-200 hover:border-[#124d8c] hover:text-[#124d8c] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              View All Specialists
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeDoctors.slice(0, 6).map((doc) => {
              const saved = savedDoctorIds.includes(doc.id);
              return (
                <article
                  key={doc.id}
                  className="group bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl overflow-hidden card-surface flex flex-col transition-transform hover:-translate-y-0.5"
                >
                  <div className="relative h-[220px] w-full bg-[#e8f0fa] dark:bg-slate-800 overflow-hidden">
                    <img
                      src={doc.avatar}
                      alt={doc.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-transparent pointer-events-none" />

                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#0b1f3a] text-[11px] font-semibold shadow-xs">
                        {doc.specialty}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e7f7f5]/95 text-[#0f766e] text-[11px] font-semibold shadow-xs">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleSave(doc.id)}
                      aria-label={saved ? `Remove ${doc.name} from saved` : `Save ${doc.name}`}
                      className={`absolute top-3 right-3 w-8.5 h-8.5 rounded-lg flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
                        saved
                          ? 'bg-[#124d8c] text-white'
                          : 'bg-white/95 text-[#475d7a] hover:text-[#124d8c]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-[17.5px] font-bold text-[#0b1f3a] dark:text-white leading-snug">
                          {doc.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#b45309] dark:text-amber-400 tabular-nums shrink-0 mt-0.5">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {doc.rating.toFixed(1)}
                        </span>
                      </div>

                      <p className="text-[13px] text-[#556b88] dark:text-slate-400">
                        {doc.roleSubtitle}
                      </p>

                      <div className="pt-1 space-y-1 text-[12.5px] text-[#5c718f] dark:text-slate-400">
                        <p className="flex items-center gap-1.5 truncate font-medium text-[#2c4463] dark:text-slate-200">
                          <Building2 className="w-3.5 h-3.5 text-[#0d9488] shrink-0" />
                          <span className="truncate">Chamber: {doc.hospital}</span>
                        </p>
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <MapPin className="w-3.5 h-3.5 text-[#7c90ac] shrink-0" />
                          <span>
                            {doc.city} · {doc.experienceYears} yrs exp
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-[#ebf1f9] dark:border-slate-800 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-medium text-[#647b99] dark:text-slate-400">
                          Consultation Fee
                        </p>
                        <p className="font-display text-[19px] font-extrabold text-[#124d8c] dark:text-[#60a5fa] tabular-nums leading-tight">
                          ৳{doc.fee.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBookDoctor(doc)}
                        className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#124d8c] to-[#0d6e7b] hover:from-[#0d3b6e] hover:to-[#0f766e] text-white text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer"
                      >
                        View &amp; Book
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Compact How MediNova Works Section */}
      <section className="bg-white dark:bg-[#0b1629] py-12 lg:py-14 border-t border-[#e5edf7] dark:border-slate-800/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-7">
            <div>
              <h2 className="font-display text-[24px] sm:text-[28px] font-extrabold tracking-[-0.025em] text-[#0b1f3a] dark:text-white leading-tight">
                How MediNova Works
              </h2>
              <p className="text-[13.5px] text-[#586d8a] dark:text-slate-400 mt-1">
                Four simple steps from search to consultation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('how-it-works')}
              className="text-[13px] font-semibold text-[#124d8c] dark:text-[#60a5fa] hover:underline self-start sm:self-auto cursor-pointer"
            >
              Learn more →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="bg-[#f8fbff] dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-4 flex items-start gap-3.5 hover:border-[#0d9488]/60 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#124d8c] to-[#0d9488] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#0d9488] dark:text-[#2dd4bf] tabular-nums">
                        {step.num}
                      </span>
                      <h3 className="font-display text-[15px] font-bold text-[#0b1f3a] dark:text-white truncate">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-[12.5px] leading-snug text-[#556b88] dark:text-slate-400">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Animated 3-Card Patient Feedback Carousel */}
      <section
        className="bg-white dark:bg-[#08111f] py-14 lg:py-16 border-t border-[#e5edf7] dark:border-slate-800/80 overflow-hidden"
        onMouseEnter={() => setIsFeedbackPaused(true)}
        onMouseLeave={() => setIsFeedbackPaused(false)}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] text-[#0b1f3a] dark:text-white text-center mb-12 sm:mb-14 text-balance">
            What our patients say?
          </h2>

          {/* Smooth Auto-Cycling Stage */}
          <div className="relative h-[340px] sm:h-[360px] flex items-center justify-center">
            {TESTIMONIALS.map((item, idx) => {
              const total = TESTIMONIALS.length;
              let offset = idx - testimonialIndex;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;

              const isCenter = offset === 0;
              const isLeft = offset === -1;
              const isRight = offset === 1;
              const isVisible = isCenter || isLeft || isRight;

              const initials = item.author
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              const positionClass = isCenter
                ? 'translate-x-0 translate-y-0 scale-100 opacity-100 z-30'
                : isLeft
                ? '-translate-x-[108%] translate-y-3 scale-[0.87] opacity-95 z-20 hidden md:block cursor-pointer hover:opacity-100 hover:scale-[0.9]'
                : isRight
                ? 'translate-x-[108%] translate-y-3 scale-[0.87] opacity-95 z-20 hidden md:block cursor-pointer hover:opacity-100 hover:scale-[0.9]'
                : offset < -1
                ? '-translate-x-[170%] translate-y-6 scale-75 opacity-0 z-0 pointer-events-none hidden md:block'
                : 'translate-x-[170%] translate-y-6 scale-75 opacity-0 z-0 pointer-events-none hidden md:block';

              const cardShape = isCenter
                ? 'rounded-[34px_28px_38px_28px]'
                : isLeft
                ? 'rounded-[34px_26px_36px_26px]'
                : 'rounded-[28px_34px_28px_36px]';

              const backingClass = isCenter
                ? 'bg-[#10a352] dark:bg-[#0d9488] rounded-[34px_30px_38px_30px] -top-2.5 -right-2.5 left-4 bottom-4 rotate-[1.8deg]'
                : isLeft
                ? 'bg-[#10a352] dark:bg-[#0d9488] rounded-[34px_26px_36px_26px] -top-2.5 -left-2.5 right-4 bottom-4 -rotate-[2deg]'
                : 'bg-[#10a352] dark:bg-[#0d9488] rounded-[28px_36px_30px_38px] top-3 -left-2.5 -right-1 -bottom-2.5 rotate-[2.2deg]';

              const cardTilt = isCenter
                ? 'rotate-[1deg]'
                : isLeft
                ? 'rotate-[-1.5deg]'
                : 'rotate-[1.5deg]';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (isCenter) {
                      setIsFeedbackPaused((prev) => !prev);
                    } else if (isVisible) {
                      setTestimonialIndex(idx);
                    }
                  }}
                  aria-hidden={!isVisible}
                  className={`absolute w-[90%] max-w-[330px] sm:max-w-[350px] pt-10 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none will-change-transform cursor-pointer ${positionClass}`}
                >
                  <div className="relative">
                    {/* Offset emerald organic backing card */}
                    <div
                      aria-hidden="true"
                      className={`absolute transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${backingClass}`}
                    />

                    {/* Main white rounded organic card */}
                    <article
                      className={`relative bg-white dark:bg-[#0f1b2e] border border-[#ecf2f8] dark:border-slate-800 ${cardShape} ${cardTilt} ${
                        isCenter
                          ? 'px-7 pt-14 pb-9 shadow-[0_24px_55px_-22px_rgba(11,31,58,0.2)] dark:shadow-[0_24px_55px_-22px_rgba(0,0,0,0.65)]'
                          : 'px-6 pt-12 pb-7 shadow-[0_16px_38px_-18px_rgba(11,31,58,0.14)] dark:shadow-[0_16px_38px_-18px_rgba(0,0,0,0.5)]'
                      } text-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]`}
                    >
                      {/* Overlapping circular avatar at top center */}
                      <div
                        className={`absolute left-1/2 -translate-x-1/2 -top-10 rounded-full bg-gradient-to-br ${item.avatarBg} text-white font-display font-bold flex items-center justify-center ring-4 ring-white dark:ring-[#0f1b2e] shadow-[0_10px_24px_-8px_rgba(11,31,58,0.32)] transition-all duration-700 ${
                          isCenter ? 'w-20 h-20 text-[22px]' : 'w-16 h-16 text-[18px]'
                        }`}
                      >
                        <span className={isCenter ? '-rotate-[1deg]' : isLeft ? 'rotate-[1.5deg]' : '-rotate-[1.5deg]'}>
                          {initials}
                        </span>
                      </div>

                      {/* Upright text inside softly tilted card */}
                      <div className={isCenter ? '-rotate-[1deg]' : isLeft ? 'rotate-[1.5deg]' : '-rotate-[1.5deg]'}>
                        <h3
                          className={`font-display font-bold text-[#0b1f3a] dark:text-white leading-tight ${
                            isCenter ? 'text-[20px]' : 'text-[18px]'
                          }`}
                        >
                          {item.author}
                        </h3>
                        <p className="text-[12.5px] font-medium text-[#7c8fa8] dark:text-slate-400 mt-0.5">
                          {item.city} · {item.specialty.split(' · ')[0]}
                        </p>

                        {/* Clean emerald double-quote glyph */}
                        <div className="my-2.5 flex justify-center" aria-hidden="true">
                          <svg
                            viewBox="0 0 28 20"
                            className={`text-[#10a352] dark:text-[#2dd4bf] fill-current ${
                              isCenter ? 'w-6 h-4' : 'w-5 h-3.5'
                            }`}
                          >
                            <path d="M10.4 0C4.9 2.3 1.4 6.8 1.4 12.6c0 4.3 2.5 7.4 6.2 7.4 3.2 0 5.5-2.3 5.5-5.3 0-2.9-2-5.1-4.8-5.1-.7 0-1.4.2-1.9.5.4-3.1 2.4-5.7 5.5-7.4L10.4 0zm15.2 0c-5.5 2.3-9 6.8-9 12.6 0 4.3 2.5 7.4 6.2 7.4 3.2 0 5.5-2.3 5.5-5.3 0-2.9-2-5.1-4.8-5.1-.7 0-1.4.2-1.9.5.4-3.1 2.4-5.7 5.5-7.4L25.6 0z" />
                          </svg>
                        </div>

                        <p
                          className={`italic leading-relaxed text-[#5c708a] dark:text-slate-300 ${
                            isCenter ? 'text-[14px]' : 'text-[12.5px]'
                          }`}
                        >
                          {item.quote}
                        </p>

                        <div
                          className="mt-3 inline-flex items-center justify-center gap-0.5"
                          aria-label={`${item.rating} out of 5 stars`}
                        >
                          {Array.from({ length: item.rating }).map((_, sIdx) => (
                            <Star
                              key={sIdx}
                              className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                            />
                          ))}
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Hollow Circle Pagination Dots + Mobile Prev/Next */}
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                setTestimonialIndex(
                  (prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length
                )
              }
              aria-label="Previous feedback"
              className="md:hidden w-8 h-8 rounded-full border border-[#d6e4f4] dark:border-slate-700 text-[#334b6b] dark:text-slate-200 flex items-center justify-center hover:border-[#10a352] hover:text-[#10a352] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-2.5" aria-label="Select patient feedback">
              {TESTIMONIALS.map((t, idx) => {
                const active = idx === testimonialIndex;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTestimonialIndex(idx)}
                    aria-label={`View feedback from ${t.author}`}
                    className={`rounded-full border-[2.5px] transition-all duration-300 cursor-pointer ${
                      active
                        ? 'w-3.5 h-3.5 border-[#10a352] dark:border-[#2dd4bf] bg-transparent scale-110'
                        : 'w-3 h-3 border-[#10a352]/40 dark:border-[#2dd4bf]/35 bg-transparent hover:border-[#10a352]/80'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                setTestimonialIndex((prev) => (prev + 1) % TESTIMONIALS.length)
              }
              aria-label="Next feedback"
              className="md:hidden w-8 h-8 rounded-full border border-[#d6e4f4] dark:border-slate-700 text-[#334b6b] dark:text-slate-200 flex items-center justify-center hover:border-[#10a352] hover:text-[#10a352] transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
