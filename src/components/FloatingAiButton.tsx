import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Sparkles, X } from 'lucide-react';
import { EnrichedAppointment } from '../lib/api';
import { AppRoute, Doctor } from '../types/telehealth';
import { UnifiedAiChat } from './UnifiedAiChat';

interface FloatingAiButtonProps {
  isAuthenticated?: boolean;
  userPhone?: string;
  onNavigate: (route: AppRoute) => void;
  onBookDoctor: (doctor: Doctor) => void;
  onAppointmentBooked?: (apt: EnrichedAppointment) => void;
  onPayAppointment?: (apt: EnrichedAppointment) => void;
}

const GREETING_KEY = 'medinova_ai_greeted_v2';

const EXACT_AI_WELCOME =
  'Hi! I\'m your MediNova AI assistant. Describe your symptoms for guidance, or say "Book an appointment" — I\'ll ask for your city and concern, match available online or clinic slots, and confirm your booking.';

export function FloatingAiButton({
  isAuthenticated,
  userPhone,
  onNavigate,
  onBookDoctor,
  onAppointmentBooked,
  onPayAppointment,
}: FloatingAiButtonProps) {
  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(GREETING_KEY)) return;
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => {
      setShowGreeting(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  const dismissGreeting = () => {
    setShowGreeting(false);
    try {
      sessionStorage.setItem(GREETING_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {!open && showGreeting && (
        <div className="relative w-[300px] sm:w-[340px] rounded-2xl bg-white dark:bg-[#0f1b2e] border border-[#cfe3f2] dark:border-slate-700 p-4 shadow-[0_18px_40px_-14px_rgba(11,31,58,0.28)] space-y-3">
          <button
            type="button"
            onClick={dismissGreeting}
            aria-label="Dismiss greeting"
            className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full text-[#647b99] hover:text-[#0b1f3a] dark:hover:text-white hover:bg-[#eef4fb] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-start gap-2.5 pr-5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#124d8c] to-[#0d9488] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#1c3554] dark:text-slate-200">
              {EXACT_AI_WELCOME}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dismissGreeting();
                setOpen(true);
              }}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-[11.5px] font-semibold cursor-pointer"
            >
              Ask AI
            </button>
            <button
              type="button"
              onClick={() => {
                dismissGreeting();
                onNavigate('specialists');
              }}
              className="flex-1 py-1.5 px-2.5 rounded-lg border border-[#d6e4f4] dark:border-slate-700 text-[#124d8c] dark:text-[#60a5fa] hover:border-[#0d9488] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Calendar className="w-3 h-3" />
              Book Now
            </button>
          </div>
        </div>
      )}

      {open && (
        <div className="w-[330px] sm:w-[375px] rounded-2xl bg-white dark:bg-[#0f1b2e] border border-[#d6e4f4] dark:border-slate-700 shadow-[0_20px_50px_-14px_rgba(11,31,58,0.28)] overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-[#124d8c] to-[#0d9488] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="font-display text-[13.5px] font-bold">MediNova AI Guide</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate('assistant');
                }}
                className="text-[11px] font-semibold text-white/90 hover:text-white inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                Full View
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI guide"
                className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <UnifiedAiChat
            compact
            isAuthenticated={isAuthenticated}
            userPhone={userPhone}
            onBookDoctor={(doc) => {
              setOpen(false);
              onBookDoctor(doc);
            }}
            onNavigate={(route) => {
              setOpen(false);
              onNavigate(route);
            }}
            onAppointmentBooked={onAppointmentBooked}
            onPayAppointment={(apt) => {
              setOpen(false);
              onPayAppointment?.(apt);
            }}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          dismissGreeting();
          setOpen((prev) => !prev);
        }}
        aria-label={open ? 'Close AI Health Assistant' : 'Open AI Health Assistant'}
        className="h-12 pl-4 pr-4 rounded-full bg-gradient-to-r from-[#124d8c] to-[#0d9488] hover:from-[#0d3b6e] hover:to-[#0f766e] text-white shadow-[0_12px_28px_-6px_rgba(13,148,136,0.55)] flex items-center gap-2 transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
      >
        {open ? <X className="w-4.5 h-4.5" /> : <Sparkles className="w-4.5 h-4.5" />}
        <span className="text-[13px] font-bold whitespace-nowrap">AI Guide</span>
      </button>
    </div>
  );
}
