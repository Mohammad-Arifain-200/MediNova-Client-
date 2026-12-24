import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Mail,
  Minus,
  Plus,
  Printer,
  Search,
  Sparkles,
  Stethoscope,
  Video,
  Zap,
} from 'lucide-react';
import { FAQS } from '../data/mockData';
import { AppRoute } from '../types/telehealth';

interface HowItWorksViewProps {
  onNavigate: (route: AppRoute) => void;
}

const STEPS = [
  {
    num: '01',
    title: 'Find or Triage',
    description:
      'Search verified doctors across 18 departments and 12 cities—or ask our AI Health Assistant for specialty guidance.',
    icon: Search,
  },
  {
    num: '02',
    title: 'Pick Verified Slot',
    description:
      'Compare Online Video and In-Person hospital chamber times with clear upfront fees listed in BDT.',
    icon: CalendarCheck,
  },
  {
    num: '03',
    title: 'Pay Securely',
    description:
      'Confirm your slot instantly using encrypted Stripe checkout with an automatic receipt and booking token.',
    icon: CreditCard,
  },
  {
    num: '04',
    title: 'Consult & Digital Rx',
    description:
      'Join from your browser or visit the chamber on time. Prescriptions and lab reports stay saved in your portal.',
    icon: FileText,
  },
];

export function HowItWorksView({ onNavigate }: HowItWorksViewProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-[#f6f9ff] dark:bg-[#08111f] min-h-[calc(100vh-72px)] py-12 sm:py-16">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <p className="text-[13px] font-semibold text-[#0d9488] dark:text-[#2dd4bf]">
            Transparent Telehealth Workflow
          </p>
          <h1 className="font-display text-[34px] sm:text-[42px] font-extrabold tracking-[-0.03em] text-[#0b1f3a] dark:text-white leading-tight text-balance">
            How MediNova Works
          </h1>
          <p className="text-[15.5px] text-[#536885] dark:text-slate-400 leading-relaxed">
            Clear fees, verified hospital chambers, and seamless handoff between online video calls and in-person visits—built to take the stress out of booking a specialist.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('specialists')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#124d8c] to-[#0d9488] hover:from-[#0d3b6e] hover:to-[#0f766e] text-white text-[13.5px] font-semibold transition-all cursor-pointer shadow-sm"
            >
              Find Specialists
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-[#0f1b2e] border border-[#d6e4f4] dark:border-slate-700 text-[#0b1f3a] dark:text-white hover:border-[#0d9488] text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#0d9488]" />
              Try AI Assistant
            </button>
          </div>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white dark:bg-[#0f1b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 flex flex-col gap-4 hover:border-[#0d9488]/60 transition-colors shadow-[0_10px_30px_-18px_rgba(11,31,58,0.1)]"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#124d8c] to-[#0d9488] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-sm font-bold text-[#0d9488] dark:text-[#2dd4bf] tabular-nums">
                    {step.num}
                  </span>
                </div>
                <h2 className="font-display text-[18px] font-bold text-[#0b1f3a] dark:text-white leading-snug">
                  {step.title}
                </h2>
                <p className="text-[13.5px] text-[#566a85] dark:text-slate-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Consultation Formats Side-by-Side Comparison */}
        <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#f2fbfc] via-white to-[#eefaf6] dark:from-[#0d1d31] dark:via-[#0f1b2e] dark:to-[#0c2328] border border-[#dcecf2] dark:border-slate-800 p-6 sm:p-9 lg:p-11 shadow-[0_22px_54px_-24px_rgba(11,31,58,0.14)]">
          {/* Top Header */}
          <div className="relative flex flex-col items-center text-center mb-9 sm:mb-10">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#e6f7fa] dark:bg-[#11313a] border border-[#bfeaf2] dark:border-[#1c525f] text-[11px] font-bold tracking-[0.06em] uppercase text-[#0c7f8f] dark:text-[#5eead4]">
              <Sparkles className="w-3 h-3" />
              Consultation Formats
            </span>
            <h2 className="mt-3 font-display text-[28px] sm:text-[36px] font-extrabold tracking-[-0.03em] text-[#0b1f3a] dark:text-white leading-tight">
              Online Video vs In-Person Visit
            </h2>
            <p className="mt-1.5 text-[14px] sm:text-[15px] text-[#586f8c] dark:text-slate-400 max-w-xl">
              Choose the consultation format that best fits your symptoms and schedule.
            </p>

            <span className="mt-3 lg:mt-0 lg:absolute lg:right-0 lg:bottom-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 dark:bg-[#0b1629] border border-[#d6e4f2] dark:border-slate-700 text-[11.5px] font-semibold text-[#354c68] dark:text-slate-300 shadow-xs">
              <Zap className="w-3 h-3 text-amber-500 fill-amber-400" />
              Real-time updates
            </span>
          </div>

          {/* Two Cards + Center Hairline Labels */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 items-stretch">
            {/* Left Card: Online Video */}
            <div className="lg:col-span-5 flex flex-col rounded-[22px] bg-white dark:bg-[#0b1629] border-2 border-[#0891b2] dark:border-[#0ea5e9] shadow-[0_18px_40px_-20px_rgba(2,132,199,0.28)] overflow-hidden">
              <div className="relative bg-gradient-to-br from-[#06b6d4] via-[#0284c7] to-[#0066ff] px-5 pt-5 pb-7 text-white">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-white/95 text-[#0284c7] flex items-center justify-center shrink-0 shadow-sm">
                    <Video className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-[20px] font-extrabold leading-tight">
                      Online Video
                    </h3>
                    <p className="text-[12.5px] text-white/88">
                      Digital Telehealth Consultation
                    </p>
                  </div>
                </div>
                <span className="absolute left-1/2 -translate-x-1/2 -bottom-3.5 inline-flex items-center whitespace-nowrap px-3.5 py-1 rounded-full bg-[#e6f9fd] dark:bg-[#0d2d3b] border border-[#b3ecf6] dark:border-[#1e6073] text-[11.5px] font-bold text-[#057a95] dark:text-[#67e8f9] shadow-xs">
                  Fastest · Instant Care
                </span>
              </div>

              <div className="flex-1 px-5 pt-8 pb-5 flex flex-col justify-between gap-4">
                <div className="divide-y divide-[#eaf1f7] dark:divide-slate-800">
                  <div className="h-[58px] flex items-center gap-3 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <CheckCircle2 className="w-4.5 h-4.5 text-[#06b6d4] shrink-0" />
                    <span className="leading-snug">
                      <span className="lg:hidden font-bold text-[#0891b2] mr-1">Best for:</span>
                      Follow-ups, report reviews, skin &amp; fever triage
                    </span>
                  </div>
                  <div className="h-[56px] flex items-center justify-between gap-2 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <span className="inline-flex items-center gap-2.5 tabular-nums">
                      <Clock className="w-4.5 h-4.5 text-[#0891b2] shrink-0" />
                      9–18 minutes
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#effaf6] dark:bg-[#10302e] border border-[#c5eedf] dark:border-teal-800 text-[11px] font-semibold text-[#0d9488] dark:text-[#5eead4] whitespace-nowrap">
                      <Zap className="w-3 h-3 text-amber-500 fill-amber-400" />
                      Avg 12 mins
                    </span>
                  </div>
                  <div className="h-[56px] flex items-center gap-3 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <FileText className="w-4.5 h-4.5 text-[#0d9488] shrink-0" />
                    <span>Uploaded immediately after call</span>
                  </div>
                  <div className="h-[56px] flex items-center justify-between gap-2 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <span className="inline-flex items-center gap-2.5 font-bold tabular-nums">
                      <CreditCard className="w-4.5 h-4.5 text-[#0d9488] shrink-0" />
                      ৳700 – ৳1,800
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f3f8fc] dark:bg-slate-800 border border-[#dce8f2] dark:border-slate-700 text-[11px] font-semibold text-[#3f5874] dark:text-slate-300 whitespace-nowrap">
                      bKash / Card / Stripe
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('specialists')}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#06c6b8] via-[#0694c9] to-[#006eff] hover:brightness-105 text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(2,132,199,0.55)] transition-all cursor-pointer"
                >
                  Book Video Visit
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Center Connector Labels (Desktop) */}
            <div className="hidden lg:flex lg:col-span-2 flex-col justify-between pt-[124px] pb-[78px] pointer-events-none select-none">
              {['BEST FOR', 'WAIT TIME', 'PRESCRIPTION', 'CONSULTATION FEE'].map((label) => (
                <div key={label} className="h-[56px] flex items-center">
                  <div className="flex-1 h-px bg-[#d6e4ee] dark:bg-slate-700" />
                  <span className="mx-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#0b1629] border border-[#dce8f2] dark:border-slate-700 text-[10px] font-bold tracking-[0.04em] text-[#455c78] dark:text-slate-300 whitespace-nowrap shadow-2xs">
                    {label}
                  </span>
                  <div className="flex-1 h-px bg-[#d6e4ee] dark:bg-slate-700" />
                </div>
              ))}
            </div>

            {/* Right Card: In-Person Chamber */}
            <div className="lg:col-span-5 flex flex-col rounded-[22px] bg-white dark:bg-[#0b1629] border border-[#cfe0e6] dark:border-slate-700 shadow-[0_18px_40px_-22px_rgba(11,31,58,0.18)] overflow-hidden">
              <div className="relative bg-gradient-to-br from-[#2ba8a0] via-[#0e8a80] to-[#08635e] px-5 pt-5 pb-7 text-white">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-white/95 text-[#0f766e] flex items-center justify-center shrink-0 shadow-sm">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-[20px] font-extrabold leading-tight">
                      In-Person Chamber
                    </h3>
                    <p className="text-[12.5px] text-white/88">
                      Hospital &amp; Clinic Visit
                    </p>
                  </div>
                </div>
                <span className="absolute left-1/2 -translate-x-1/2 -bottom-3.5 inline-flex items-center whitespace-nowrap px-3.5 py-1 rounded-full bg-[#e6f7f3] dark:bg-[#10302e] border border-[#b4e4da] dark:border-[#1c5e56] text-[11.5px] font-bold text-[#0e6f67] dark:text-[#5eead4] shadow-xs">
                  Comprehensive · In-Clinic
                </span>
              </div>

              <div className="flex-1 px-5 pt-8 pb-5 flex flex-col justify-between gap-4">
                <div className="divide-y divide-[#eaf1f7] dark:divide-slate-800">
                  <div className="h-[58px] flex items-center gap-3 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <Stethoscope className="w-4.5 h-4.5 text-[#0f766e] shrink-0" />
                    <span className="leading-snug">
                      <span className="lg:hidden font-bold text-[#0f766e] mr-1">Best for:</span>
                      Physical exams, ECG, pediatric &amp; dental checks
                    </span>
                  </div>
                  <div className="h-[56px] flex items-center gap-3 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <Clock className="w-4.5 h-4.5 text-[#0f766e] shrink-0" />
                    <span>Token-managed chamber slot</span>
                  </div>
                  <div className="h-[56px] flex items-center gap-3 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <Printer className="w-4.5 h-4.5 text-[#0f766e] shrink-0" />
                    <span>Printed + saved to Patient Portal</span>
                  </div>
                  <div className="h-[56px] flex items-center justify-between gap-2 text-[13.5px] text-[#1f344d] dark:text-slate-200">
                    <span className="inline-flex items-center gap-2.5 font-bold tabular-nums">
                      <CreditCard className="w-4.5 h-4.5 text-[#0f766e] shrink-0" />
                      ৳700 – ৳1,800
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f3f8fc] dark:bg-slate-800 border border-[#dce8f2] dark:border-slate-700 text-[11px] font-semibold text-[#3f5874] dark:text-slate-300 whitespace-nowrap">
                      Cash / Card / Wallet
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('specialists')}
                  className="w-full py-3 px-4 rounded-xl bg-white dark:bg-[#0f1b2e] border border-[#b9d2da] dark:border-slate-600 hover:border-[#0f766e] hover:bg-[#f2fbf9] dark:hover:bg-[#132c2f] text-[#0b1f3a] dark:text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  Schedule Chamber Visit
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Redesigned FAQ Section (matching user reference design) */}
        <section className="bg-white dark:bg-[#0f1b2e] border border-[#e5edf7] dark:border-slate-800 rounded-3xl p-7 sm:p-10 lg:p-12 shadow-[0_18px_48px_-24px_rgba(11,31,58,0.12)]">
          <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
            <h2 className="font-display text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#0c4f54] dark:text-[#5eead4] leading-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-[13.5px] sm:text-[14px] text-[#5e738d] dark:text-slate-400 leading-relaxed">
              Quick answers about bookings, verified hospital chambers, digital prescriptions, and online consultations on MediNova.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
            {/* Left Gradient Support Card */}
            <div className="lg:col-span-4 relative overflow-hidden rounded-[22px] bg-gradient-to-b from-[#066d91] via-[#178b7e] to-[#65b44b] p-7 sm:p-8 text-white flex flex-col items-center justify-between text-center min-h-[310px]">
              {/* Subtle translucent botanical curve accent */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 180"
                className="absolute -bottom-8 -right-6 w-44 h-44 text-white/15 fill-none stroke-current pointer-events-none"
              >
                <path
                  d="M20 170 C 40 110, 95 75, 165 65 C 145 125, 95 160, 20 170 Z"
                  strokeWidth="2.5"
                />
                <path
                  d="M55 165 C 70 118, 105 90, 150 80"
                  strokeWidth="2"
                />
                <path
                  d="M15 125 C 35 80, 72 52, 122 45 C 102 90, 68 118, 15 125 Z"
                  strokeWidth="2"
                />
              </svg>

              <div className="relative z-10 flex flex-col items-center space-y-4 my-auto">
                {/* Overlapping white chat bubbles with question mark */}
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  className="drop-shadow-xs"
                >
                  <circle cx="28" cy="27" r="17" fill="white" />
                  <path d="M18 39 L15 47 L25 42 Z" fill="white" />
                  <path
                    d="M42 29 C49 29 54 34 54 40 C54 43 52.8 45.8 50.8 47.8 L52.5 53.5 L46.2 50.8 C44.9 51.2 43.5 51.4 42 51.4 C35.2 51.4 30 46.7 30 40.2 C30 34 35.2 29 42 29 Z"
                    fill="white"
                    fillOpacity="0.92"
                    stroke="#0d7c86"
                    strokeWidth="2"
                  />
                  <text
                    x="28"
                    y="34"
                    textAnchor="middle"
                    fill="#0d7c86"
                    fontSize="21"
                    fontWeight="800"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    ?
                  </text>
                </svg>

                <h3 className="font-display text-[23px] font-bold leading-snug">
                  Do you have more questions?
                </h3>
                <p className="text-[12.5px] leading-relaxed text-white/90 max-w-[230px]">
                  Have more questions? Our care team is ready to help with appointments, billing, and specialist guidance.
                </p>
              </div>

              <a
                href="mailto:support@medinova.com"
                className="relative z-10 mt-6 w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-white text-[#0b3e47] hover:bg-emerald-50 text-[13.5px] font-bold transition-colors shadow-sm"
              >
                <Mail className="w-4 h-4 text-[#0d7c86]" />
                Direct Mail
              </a>
            </div>

            {/* Right Accordion Column */}
            <div className="lg:col-span-8 flex flex-col justify-center space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className={`rounded-xl transition-colors duration-200 overflow-hidden ${
                      isOpen
                        ? 'bg-[#edf5ec] dark:bg-[#112a2b]'
                        : 'bg-[#f4f6f7] dark:bg-[#0b1629] hover:bg-[#edf1f3] dark:hover:bg-[#13223b]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="font-display font-semibold text-[15px] text-[#0f2536] dark:text-white leading-snug">
                        {faq.q}
                      </span>
                      <span className="text-[#0c4f54] dark:text-[#5eead4] shrink-0">
                        {isOpen ? (
                          <Minus className="w-4 h-4 stroke-[2.4]" />
                        ) : (
                          <Plus className="w-4 h-4 stroke-[2.4]" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4.5 text-[13.5px] text-[#455b69] dark:text-slate-300 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
