import { Sparkles } from 'lucide-react';
import { EnrichedAppointment } from '../lib/api';
import { AppRoute, Doctor } from '../types/telehealth';
import { UnifiedAiChat } from './UnifiedAiChat';

interface AssistantViewProps {
  isAuthenticated?: boolean;
  userPhone?: string;
  onBookDoctor: (doctor: Doctor) => void;
  onSelectDepartment: (departmentId: string) => void;
  onNavigate?: (route: AppRoute) => void;
  onAppointmentBooked?: (apt: EnrichedAppointment) => void;
  onPayAppointment?: (apt: EnrichedAppointment) => void;
}

export function AssistantView({
  isAuthenticated,
  userPhone,
  onBookDoctor,
  onSelectDepartment,
  onNavigate,
  onAppointmentBooked,
  onPayAppointment,
}: AssistantViewProps) {
  return (
    <div className="bg-[#f4f8fc] dark:bg-[#08111f] min-h-[calc(100vh-72px)] py-10">
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e7f7f5] dark:bg-[#123338] text-[#0f766e] dark:text-[#2dd4bf] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            AI Health Assistant &amp; Guide · Voice + বাংলা &amp; English
          </span>
          <h1 className="font-display text-[30px] sm:text-[36px] font-extrabold text-[#0b1f3a] dark:text-white tracking-[-0.025em]">
            Smart Symptom &amp; Booking Guide
          </h1>
          <p className="text-sm sm:text-[15px] text-[#556b88] dark:text-slate-400">
            Speak or type in বাংলা or English to match specialists, book appointments (today or future dates), and review your daily health trends.
          </p>
        </div>

        <div className="bg-white dark:bg-[#0f1b2e] border border-[#dbe7f4] dark:border-slate-800 rounded-3xl overflow-hidden card-surface flex flex-col min-h-[520px]">
          <UnifiedAiChat
            isAuthenticated={isAuthenticated}
            userPhone={userPhone}
            onBookDoctor={onBookDoctor}
            onSelectDepartment={onSelectDepartment}
            onNavigate={onNavigate}
            onAppointmentBooked={onAppointmentBooked}
            onPayAppointment={onPayAppointment}
          />
        </div>
      </div>
    </div>
  );
}
