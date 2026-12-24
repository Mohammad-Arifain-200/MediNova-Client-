import { Building2, HeartPulse, ShieldCheck, Sparkles, Users } from 'lucide-react';
import type { AppRoute } from '../types/telehealth';

interface AboutViewProps {
  onNavigate: (route: AppRoute) => void;
}

const ADVISORY_TEAM = [
  {
    name: 'Prof. Dr. Kamal Hossain',
    role: 'Chief Medical Advisor · Cardiology',
    org: 'Dhaka Heart Institute',
  },
  {
    name: 'Dr. Nusrat Jahan',
    role: 'Telehealth Clinical Lead · Pediatrics',
    org: 'Chattogram Child Care Centre',
  },
  {
    name: 'Dr. Tasneem Ahmed',
    role: 'Quality & Digital Rx Standards',
    org: 'Sylhet Health Hub',
  },
];

const PARTNERS = [
  'National Heart Care Clinic, Dhaka',
  'Dhaka NeuroScience Institute',
  'Chattogram Child Care Centre',
  'Apex Skin & Laser Care',
  'Metro Bone & Joint Center, Sylhet',
  'Popular & Ibn Sina Diagnostic Network',
];

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="bg-[#f4f8fc] dark:bg-[#08111f] min-h-[calc(100vh-72px)] py-12 lg:py-16">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="bg-gradient-to-br from-[#0b1f3a] via-[#124d8c] to-[#0d7377] text-white rounded-3xl p-8 sm:p-12 space-y-4 card-surface">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-teal-200 text-xs font-semibold">
            <HeartPulse className="w-3.5 h-3.5" />
            About MediNova
          </span>
          <h1 className="font-display text-[32px] sm:text-[40px] font-extrabold tracking-[-0.025em] leading-tight">
            Connected Healthcare Built for Bangladesh
          </h1>
          <p className="text-[15.5px] text-blue-100 max-w-2xl leading-relaxed">
            MediNova bridges patients across Dhaka, Chattogram, and Sylhet with BMDC-verified specialists through real-time online video consultations, confirmed chamber slots, transparent pricing in BDT, and structured digital prescriptions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 space-y-2.5 card-surface">
            <ShieldCheck className="w-6 h-6 text-[#0d9488]" />
            <h2 className="font-display text-[19px] font-bold text-[#0b1f3a] dark:text-white">
              Verified Clinical Standards
            </h2>
            <p className="text-sm text-[#556b88] dark:text-slate-400 leading-relaxed">
              Every listed specialist passes BMDC registration verification and displays transparent first-visit and follow-up consultation fees upfront.
            </p>
          </div>

          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 space-y-2.5 card-surface">
            <Sparkles className="w-6 h-6 text-[#124d8c] dark:text-[#60a5fa]" />
            <h2 className="font-display text-[19px] font-bold text-[#0b1f3a] dark:text-white">
              Responsible AI Guidance
            </h2>
            <p className="text-sm text-[#556b88] dark:text-slate-400 leading-relaxed">
              Our built-in AI Health Assistant helps patients identify the right department before booking while clearly emphasizing licensed clinical evaluation.
            </p>
          </div>

          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 space-y-2.5 card-surface">
            <Users className="w-6 h-6 text-[#0d9488]" />
            <h2 className="font-display text-[19px] font-bold text-[#0b1f3a] dark:text-white">
              Zero Hidden Queues
            </h2>
            <p className="text-sm text-[#556b88] dark:text-slate-400 leading-relaxed">
              Real-time slot collision protection ensures confirmed online and chamber appointments are never double-booked.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 card-surface">
            <h2 className="font-display text-[22px] font-bold text-[#0b1f3a] dark:text-white">
              Clinical Advisory Board
            </h2>
            <div className="space-y-4">
              {ADVISORY_TEAM.map((member) => (
                <div
                  key={member.name}
                  className="p-4 rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#e3ecf7] dark:border-slate-800"
                >
                  <p className="font-display text-[15.5px] font-bold text-[#0b1f3a] dark:text-white">
                    {member.name}
                  </p>
                  <p className="text-xs font-semibold text-[#0d9488] dark:text-[#2dd4bf] mt-0.5">
                    {member.role}
                  </p>
                  <p className="text-xs text-[#556b88] dark:text-slate-400 mt-0.5">{member.org}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 card-surface">
            <h2 className="font-display text-[22px] font-bold text-[#0b1f3a] dark:text-white">
              Partner Medical Centers
            </h2>
            <ul className="space-y-3">
              {PARTNERS.map((center) => (
                <li
                  key={center}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] text-sm font-medium text-[#0b1f3a] dark:text-slate-200"
                >
                  <Building2 className="w-4 h-4 text-[#124d8c] dark:text-[#60a5fa] shrink-0" />
                  <span>{center}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('specialists')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] text-white text-sm font-semibold cursor-pointer"
            >
              Explore Verified Specialists
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
