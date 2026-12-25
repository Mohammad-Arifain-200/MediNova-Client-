import { Mail, MapPin, Phone } from 'lucide-react';
import { AppRoute } from '../types/telehealth';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#06213d] text-white border-t-[3px] border-[#0ea5e9]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Brand & Socials */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded-xl"
            >
              <svg width="38" height="38" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
                <defs>
                  <linearGradient id="mn-foot-logo" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#26c6da" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 5C14 3.89543 14.8954 3 16 3H20C21.1046 3 22 3.89543 22 5V14H31C32.1046 14 33 14.8954 33 16V20C33 21.1046 32.1046 22 31 22H22V31C22 32.1046 21.1046 33 20 33H16C14.8954 33 14 32.1046 14 31V22H5C3.89543 22 3 21.1046 3 20V16C3 14.8954 3.89543 14 5 14H14V5Z"
                  fill="url(#mn-foot-logo)"
                />
                <path
                  d="M8 18H13.5L15.8 13.5L19 22.5L21.5 18H28"
                  stroke="white"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <p className="font-display text-[22px] font-extrabold tracking-[-0.03em] leading-none text-white">
                  Medi<span className="text-[#38bdf8]">Nova</span>
                </p>
                <p className="text-[12px] text-slate-300 mt-0.5">Your Health, Our Priority</p>
              </div>
            </button>

            <p className="text-[13.5px] leading-relaxed text-slate-300 max-w-xs">
              Connecting patients with BMDC-verified specialists across 18 departments and 12 cities in Bangladesh.
            </p>

            {/* Social Links: X, Facebook, WhatsApp */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow MediNova on X"
                className="w-9 h-9 rounded-full bg-white/8 border border-white/15 hover:bg-[#22b8cf] hover:border-[#22b8cf] text-white flex items-center justify-center transition-colors shrink-0"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>

              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow MediNova on Facebook"
                className="w-9 h-9 rounded-full bg-white/8 border border-white/15 hover:bg-[#1877f2] hover:border-[#1877f2] text-white flex items-center justify-center transition-colors shrink-0"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.13A22.7 22.7 0 0 0 14.32 4c-2.45 0-4.13 1.5-4.13 4.24v2.36H7.42v3.2h2.77V22h3.31z" />
                </svg>
              </a>

              <a
                href="https://wa.me/8809612004400"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with MediNova on WhatsApp"
                className="w-9 h-9 rounded-full bg-white/8 border border-white/15 hover:bg-[#25d366] hover:border-[#25d366] text-white flex items-center justify-center transition-colors shrink-0"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M12.04 2C6.54 2 2.07 6.47 2.07 11.97c0 1.76.46 3.48 1.33 5L2 22l5.16-1.35a9.92 9.92 0 0 0 4.88 1.24h.01c5.5 0 9.97-4.47 9.97-9.97 0-2.66-1.04-5.16-2.92-7.04A9.9 9.9 0 0 0 12.04 2zm5.82 14.23c-.24.69-1.43 1.32-1.97 1.4-.5.08-1.14.11-1.84-.11-.42-.13-.96-.31-1.66-.61-2.92-1.26-4.83-4.2-4.97-4.4-.15-.2-1.19-1.58-1.19-3.01 0-1.43.75-2.14 1.02-2.43.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.33.02.53-.1.2-.15.32-.29.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.26 1.64 2.04 1.13 1 2.07 1.31 2.36 1.46.29.14.47.12.64-.07.18-.2.74-.86.94-1.16.2-.29.39-.24.66-.14.27.1 1.72.81 2.02.96.29.15.49.22.56.34.07.12.07.7-.17 1.39z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Explore (Separate clean links) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-[14px] font-bold text-white tracking-wide">
              Explore
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('specialists')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Find Specialists
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('departments')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Departments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  AI Health Assistant
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Company (Separate clean links) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display text-[14px] font-bold text-white tracking-wide">
              Company
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Contact Support
                </button>
              </li>
              <li>
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('login');
                  }}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Patient Login
                </a>
              </li>
              <li>
                <a
                  href="/doctor/login"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('doctor-login');
                  }}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Doctor Portal
                </a>
              </li>
              <li>
                <a
                  href="/admin/login"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('admin-login');
                  }}
                  className="hover:text-[#38bdf8] transition-colors cursor-pointer"
                >
                  Admin Portal
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact Info */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-[14px] font-bold text-white tracking-wide">
              Get in Touch
            </h3>
            <ul className="space-y-3 text-[13.5px] text-slate-300">
              <li>
                <a
                  href="tel:+8809612004400"
                  className="flex items-start gap-2.5 hover:text-[#38bdf8] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#38bdf8] mt-0.5 shrink-0" />
                  <span className="leading-snug">
                    <span className="block font-semibold text-white tabular-nums">
                      +880 9612-004400
                    </span>
                    <span className="block text-[12px] text-slate-400">24/7 Care Support</span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@medinova.com"
                  className="flex items-center gap-2.5 hover:text-[#38bdf8] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  <span>support@medinova.com</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#38bdf8] shrink-0" />
                <span>Dhaka, Bangladesh</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Clean Bottom Copyright Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[12.5px] text-slate-400">
            © 2026 MediNova. All rights reserved.
          </p>

          <svg
            aria-hidden="true"
            viewBox="0 0 130 28"
            className="w-[100px] h-[22px] shrink-0 opacity-85"
          >
            <path
              d="M0,16 L40,16 L48,8 L56,24 L66,4 L74,22 L82,13 L89,16 L100,16"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M111,12 C111,7 117,6 120,10 C123,6 128,7 128,12 C128,18 120,23 120,23 C120,23 111,18 111,12 Z"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Slim Gradient Bottom Line */}
      <div className="h-[5px] w-full bg-gradient-to-r from-[#0ea5e9] via-[#0284c7] to-[#0d9488]" />
    </footer>
  );
}
