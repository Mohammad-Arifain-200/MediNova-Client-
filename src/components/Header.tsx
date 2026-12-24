import { useState } from 'react';
import {
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sparkles,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { AppRoute, UserRole } from '../types/telehealth';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  role: UserRole;
  userName: string;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon?: boolean }[] = [
  { id: 'home', label: 'Home' },
  { id: 'specialists', label: 'Specialists' },
  { id: 'departments', label: 'Departments' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'assistant', label: 'AI Assistant', icon: true },
];

export function Header({
  route,
  onNavigate,
  isDark,
  onToggleTheme,
  role,
  userName,
  onSignOut,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const portalRoute: AppRoute =
    role === 'admin' ? 'admin' : role === 'doctor' ? 'doctor' : 'patient';

  const portalLabel =
    role === 'admin'
      ? 'Admin Portal'
      : role === 'doctor'
      ? 'Doctor Portal'
      : userName.split(' ')[0];

  return (
    <header
      className={`sticky top-0 z-40 transition-colors ${
        route === 'home'
          ? 'bg-white/72 dark:bg-[#08111f]/86 backdrop-blur-xl border-b border-white/60 dark:border-slate-800/80 shadow-[0_8px_32px_-18px_rgba(13,148,136,0.22)]'
          : 'bg-white/88 dark:bg-[#08111f]/90 backdrop-blur-lg border-b border-[#dde8f5] dark:border-slate-800/80 shadow-[0_4px_24px_-16px_rgba(11,31,58,0.16)]'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4 lg:gap-8">
        <BrandMark onClick={() => handleNav('home')} />

        {/* Desktop Centered Floating Glass Navigation Capsule */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-white/78 dark:bg-[#0f1b2e]/90 border border-[#d6eef2] dark:border-slate-800 shadow-[0_6px_22px_-10px_rgba(11,31,58,0.14)] backdrop-blur-md"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-4 py-1.5 rounded-full text-[13.5px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#e3f7fa] dark:bg-[#143742] text-[#087f8c] dark:text-[#2dd4bf] shadow-[0_2px_10px_-3px_rgba(13,148,136,0.22)] font-semibold'
                    : 'text-[#1c3554] dark:text-slate-300 hover:text-[#087f8c] dark:hover:text-white'
                }`}
              >
                {item.icon && (
                  <Sparkles className="w-3.5 h-3.5 text-[#0d9488] dark:text-[#2dd4bf]" />
                )}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls — Only Login button when signed out */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 rounded-full border border-white/80 dark:border-slate-700 bg-white/85 dark:bg-[#0f1b2e] text-[#1c3554] dark:text-slate-200 hover:border-[#0d9488] hover:text-[#0d9488] dark:hover:border-[#2dd4bf] dark:hover:text-[#2dd4bf] shadow-[0_4px_14px_-6px_rgba(11,31,58,0.16)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {role === 'guest' ? (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:from-[#0f766e] hover:to-[#0369a1] text-white text-[13.5px] font-semibold shadow-[0_8px_20px_-6px_rgba(13,148,136,0.5)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Login
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleNav(portalRoute)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === portalRoute
                    ? 'bg-[#124d8c] text-white'
                    : 'bg-[#eef5fc] text-[#124d8c] dark:bg-[#1a2b46] dark:text-[#60a5fa] hover:bg-[#dce9f9]'
                }`}
              >
                <UserCircle2 className="w-4 h-4" />
                {portalLabel}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="w-10 h-10 rounded-full border border-[#dce7f4] dark:border-slate-700 text-[#4f6787] dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-10 h-10 rounded-full border border-[#dce7f4] dark:border-slate-700 bg-white dark:bg-[#0f1b2e] flex items-center justify-center text-[#0b1f3a] dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#dde8f5] dark:border-slate-800 bg-white dark:bg-[#0b1629] px-4 py-4 space-y-2 shadow-lg">
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-4 py-3 rounded-xl text-[14.5px] font-medium flex items-center gap-2.5 cursor-pointer min-h-[44px] ${
                  active
                    ? 'bg-[#eef5fc] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] font-semibold'
                    : 'text-[#334b6b] dark:text-slate-200 hover:bg-[#f4f8fc] dark:hover:bg-slate-800/60'
                }`}
              >
                {item.icon && <Sparkles className="w-4 h-4 text-[#0d9488]" />}
                {item.label}
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-[#e5edf7] dark:border-slate-800 space-y-2">
            {role === 'guest' ? (
              <button
                type="button"
                onClick={() => handleNav('login')}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#124d8c] to-[#0d6e7b] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
              >
                <LogIn className="w-4 h-4" />
                Login
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav(portalRoute)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#eef5fc] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] text-sm font-semibold cursor-pointer min-h-[44px]"
                >
                  <UserCircle2 className="w-4 h-4" />
                  {portalLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-sm font-semibold cursor-pointer min-h-[44px]"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
