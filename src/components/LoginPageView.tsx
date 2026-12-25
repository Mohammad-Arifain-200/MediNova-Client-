import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  Stethoscope,
  User,
} from 'lucide-react';
import { CITIES, DEPARTMENTS } from '../data/mockData';
import { apiRequest, AuthUser, setAuthToken } from '../lib/api';
import { Doctor, UserRole } from '../types/telehealth';
import { BrandMark } from './BrandMark';
import { DoctorAvatar } from './DoctorAvatar';
import { useToast } from './ToastProvider';

interface LoginPageViewProps {
  portalRole: Exclude<UserRole, 'guest'>;
  pendingDoctor: Doctor | null;
  onBackHome: () => void;
  onAuthenticate: (user: AuthUser) => void;
}

const PORTAL_META: Record<
  Exclude<UserRole, 'guest'>,
  {
    loginTitle: string;
    registerTitle: string;
    loginSub: string;
    registerSub: string;
    panelTitle: string;
    loginTagline: string;
    registerTagline: string;
    Icon: typeof User;
  }
> = {
  patient: {
    loginTitle: 'Login',
    registerTitle: 'Create Account',
    loginSub: 'Sign in to access your healthcare portal',
    registerSub: 'Join MediNova and manage your health workspace',
    panelTitle: 'Your Personal Health Workspace',
    loginTagline: 'Empowering Healthcare, One Click at a Time.',
    registerTagline: 'Streamline consultations, prescriptions, and digital care.',
    Icon: User,
  },
  doctor: {
    loginTitle: 'Doctor Sign In',
    registerTitle: 'Register as Specialist',
    loginSub: 'Access your consultation queue, slots, and analytics',
    registerSub: 'Submit your BMDC credentials for verification',
    panelTitle: 'Clinical Specialist Console',
    loginTagline: 'Manage Daily Slots, Patients & Digital Prescriptions.',
    registerTagline: 'Verified BMDC specialists powering modern telehealth.',
    Icon: Stethoscope,
  },
  admin: {
    loginTitle: 'Admin Console',
    registerTitle: 'First-Time Admin Setup',
    loginSub: 'Sign in with your authorized administrator credentials',
    registerSub: 'Configure your administrator password to lock the console',
    panelTitle: 'Platform Control Center',
    loginTagline: 'Verification, Departments, Users & Stripe Audit.',
    registerTagline: 'Protected role-based governance for MediNova.',
    Icon: Shield,
  },
};

function BrandCrossIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mn-auth-cross" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#124d8c" />
        </linearGradient>
      </defs>
      <path
        d="M14 5C14 3.89543 14.8954 3 16 3H20C21.1046 3 22 3.89543 22 5V14H31C32.1046 14 33 14.8954 33 16V20C33 21.1046 32.1046 22 31 22H22V31C22 32.1046 21.1046 33 20 33H16C14.8954 33 14 32.1046 14 31V22H5C3.89543 22 3 21.1046 3 20V16C3 14.8954 3.89543 14 5 14H14V5Z"
        fill="url(#mn-auth-cross)"
      />
      <path
        d="M8 18H13.5L15.8 13.5L19 22.5L21.5 18H28"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.27a12 12 0 0 0 0 10.82l4.01-3.11Z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75Z" />
    </svg>
  );
}

export function LoginPageView({
  portalRole,
  pendingDoctor,
  onBackHome,
  onAuthenticate,
}: LoginPageViewProps) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bmdc, setBmdc] = useState('');
  const [specialty, setSpecialty] = useState('Cardiology');
  const [hospital, setHospital] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [googleClientId, setGoogleClientId] = useState<string | null>(
    () => (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || null
  );

  const meta = PORTAL_META[portalRole];
  const isAdminSetupMode = portalRole === 'admin' && !adminConfigured;
  const isRegister = tab === 'register' || isAdminSetupMode;

  // Live password requirement checks
  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const allPasswordRulesMet =
    hasMinLen && hasUpper && hasLower && hasNumber && hasSpecial;

  useEffect(() => {
    if (portalRole === 'admin') {
      apiRequest<{ configured: boolean }>('/api/auth/admin/status')
        .then((res) => {
          setAdminConfigured(res.configured);
          if (!res.configured) setTab('register');
        })
        .catch(() => {});
    } else {
      apiRequest<{ configured: boolean; clientId: string | null }>('/api/auth/google/config')
        .then((res) => {
          if (res.configured && res.clientId) {
            setGoogleClientId(res.clientId);
          }
        })
        .catch(() => {});
    }
  }, [portalRole]);

  const switchTab = (next: 'login' | 'register') => {
    setTab(next);
    setError('');
  };

  const handleForgotPassword = () => {
    showToast(
      'Enter your registered email or contact support@medinova.com to reset your password.',
      'info'
    );
  };

  const handleGoogleSignIn = async () => {
    if (portalRole === 'admin') return;
    if (!googleClientId) {
      const msg =
        'Google OAuth is unavailable right now. Please sign in or create an account with email and password.';
      setError(msg);
      showToast(msg, 'warning');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const w = window as unknown as {
        google?: {
          accounts?: {
            oauth2?: {
              initTokenClient: (opts: {
                client_id: string;
                scope: string;
                callback: (resp: { access_token?: string; error?: string; error_description?: string }) => void;
                error_callback?: (err: { type?: string; message?: string }) => void;
              }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
            };
          };
        };
      };

      if (!w.google?.accounts?.oauth2) {
        await new Promise<void>((resolve, reject) => {
          const existing = document.querySelector<HTMLScriptElement>(
            'script[src="https://accounts.google.com/gsi/client"]'
          );
          if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener(
              'error',
              () => reject(new Error('Could not load Google Sign-In script.')),
              { once: true }
            );
            return;
          }
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Could not load Google Sign-In script.'));
          document.head.appendChild(script);
        });
      }

      if (!w.google?.accounts?.oauth2) {
        throw new Error('Google Sign-In failed to initialize. Please try again.');
      }

      const tokenClient = w.google.accounts.oauth2.initTokenClient({
        client_id: googleClientId,
        scope: 'openid email profile',
        callback: async (response) => {
          if (response.error || !response.access_token) {
            const msg =
              response.error === 'access_denied'
                ? 'Google sign-in was cancelled.'
                : response.error_description || 'Google sign-in could not be completed.';
            setError(msg);
            showToast(msg, 'warning');
            setLoading(false);
            return;
          }
          try {
            const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/google', {
              method: 'POST',
              body: JSON.stringify({ role: portalRole, accessToken: response.access_token }),
            });
            setAuthToken(data.token);
            showToast(`Signed in with Google as ${data.user.name}.`, 'success');
            onAuthenticate(data.user);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
            setError(msg);
            showToast(msg, 'error');
          } finally {
            setLoading(false);
          }
        },
        error_callback: () => {
          setLoading(false);
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
      showToast(msg, 'error');
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (isRegister) {
      if (!allPasswordRulesMet) {
        setError(
          'Password must be at least 8 characters and include 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isAdminSetupMode) {
        const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/admin/setup', {
          method: 'POST',
          body: JSON.stringify({
            name: fullName.trim() || 'Platform Administrator',
            email: email.trim(),
            password,
          }),
        });
        setAuthToken(data.token);
        showToast('Admin account configured and signed in.', 'success');
        onAuthenticate(data.user);
        return;
      }

      if (tab === 'register') {
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        if (!phone.trim() || phone.trim().length < 7) {
          setError('Please enter a valid phone number.');
          setLoading(false);
          return;
        }
        const parsedAge = Number(age);
        if (!age.trim() || !Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
          setError('Please enter a valid age between 1 and 120.');
          setLoading(false);
          return;
        }
        if (!city.trim()) {
          setError('Please select your city.');
          setLoading(false);
          return;
        }
        if (portalRole === 'doctor' && !bmdc.trim()) {
          setError('Please enter your BMDC registration number.');
          setLoading(false);
          return;
        }

        const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            role: portalRole,
            name: fullName.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
            age: parsedAge,
            city,
            avatar: avatarUrl.trim(),
            bmdcReg: bmdc.trim(),
            specialty,
            hospital: hospital.trim(),
          }),
        });
        setAuthToken(data.token);
        showToast(
          portalRole === 'doctor'
            ? 'Doctor account created! Verification application submitted to Admin.'
            : `Welcome to MediNova, ${data.user.name}!`,
          'success'
        );
        onAuthenticate(data.user);
      } else {
        const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            role: portalRole,
            email: email.trim(),
            password,
          }),
        });
        setAuthToken(data.token);
        showToast(`Welcome back, ${data.user.name}.`, 'success');
        onAuthenticate(data.user);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const isWorkspaceAuth = portalRole === 'doctor' || portalRole === 'admin';

  if (isWorkspaceAuth) {
    const isAdminPortal = portalRole === 'admin';
    const highlights = isAdminPortal
      ? [
          'Verify specialist credentials & approve BMDC applications',
          'Manage departments, platform users, and bookings',
          'Audit payments, refunds, and patient support tickets',
        ]
      : [
          'Manage daily consultation schedule & available slots',
          'Review patient queue, video calls, and digital prescriptions',
          'Track consultation earnings and specialty analytics live',
        ];

    return (
      <div className="min-h-screen bg-canvas font-sans text-ink flex flex-col">
        {/* Clean Minimal Workspace Auth Header (no public site navbar) */}
        <header className="h-[72px] w-full max-w-[1160px] mx-auto px-4 sm:px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="flex cursor-pointer items-center gap-3 text-left"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-brand text-white shadow-xs">
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12h5l3-7 4 14 3-7h5" />
              </svg>
            </span>
            <div>
              <div className="font-heading text-[21px] leading-tight font-extrabold tracking-tight text-ink">
                Medi<span className="text-brand">Nova</span>
              </div>
              <div className="text-[10.5px] font-bold tracking-[.14em] text-muted uppercase">
                Healthcare
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3.5 text-sm font-bold text-ink transition-colors hover:bg-[#eaf2f2]"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to Home</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 pb-12">
          <div className="w-full max-w-[1040px] rounded-2xl border border-line bg-white shadow-[0_18px_48px_-24px_rgba(21,40,44,0.18)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[590px]">
            {/* Left Clinical Teal Brand Panel */}
            <div className="relative lg:col-span-5 bg-[#065256] text-white p-7 sm:p-9 flex flex-col justify-between overflow-hidden">
              <img
                src="/images/auth_doctor_panel_1797789988507.jpg"
                alt="MediNova clinical specialist"
                className={`absolute inset-0 w-full h-full object-cover object-top ${
                  isAdminPortal ? 'opacity-15 mix-blend-luminosity' : 'opacity-25'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#064c50]/95 via-[#08787d]/88 to-[#053b3e]/95 pointer-events-none" />

              <div className="relative z-10 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/12 border border-white/20 px-3 py-1.5 text-[11px] font-bold tracking-[.12em] uppercase">
                  <span className="size-2 rounded-full bg-[#38e2be]" />
                  {isAdminPortal ? 'Administration' : 'Specialist Workspace'}
                </div>

                <div className="space-y-3">
                  <h2 className="font-heading text-[28px] sm:text-[32px] font-extrabold leading-[1.15] tracking-[-0.03em]">
                    {isAdminPortal ? 'MediNova Admin Console' : 'MediNova Doctor Portal'}
                  </h2>
                  <p className="text-sm text-white/85 leading-relaxed">
                    {isRegister ? meta.registerTagline : meta.loginTagline}
                  </p>
                </div>

                <ul className="space-y-3 pt-2">
                  {highlights.map((text) => (
                    <li key={text} className="flex items-start gap-2.5 text-[13.5px] text-white/90">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15 text-[#6cf0d4]">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <span className="leading-snug">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-white/75">
                <span>Role-isolated workspace</span>
                <span className="font-bold text-white/90">
                  {isAdminPortal ? '/admin' : '/doctor'}
                </span>
              </div>
            </div>

            {/* Right Clean Form Panel */}
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
              <div className="w-full max-w-[440px] mx-auto space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold tracking-[.12em] text-brand uppercase">
                    <meta.Icon className="w-4 h-4" />
                    <span>{isAdminPortal ? 'Admin Access' : 'Doctor Access'}</span>
                  </div>
                  <h1 className="font-heading text-[28px] font-extrabold text-ink tracking-[-0.03em] leading-tight">
                    {isRegister ? meta.registerTitle : meta.loginTitle}
                  </h1>
                  <p className="text-sm text-muted">
                    {isRegister ? meta.registerSub : meta.loginSub}
                  </p>
                </div>

                {!isAdminPortal && (
                  <div
                    role="tablist"
                    aria-label="Doctor authentication mode"
                    className="grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1 border border-line"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === 'login'}
                      onClick={() => switchTab('login')}
                      className={`min-h-10 cursor-pointer rounded-lg text-sm font-bold transition-colors ${
                        tab === 'login' ? 'bg-brand text-white shadow-xs' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === 'register'}
                      onClick={() => switchTab('register')}
                      className={`min-h-10 cursor-pointer rounded-lg text-sm font-bold transition-colors ${
                        tab === 'register' ? 'bg-brand text-white shadow-xs' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Register
                    </button>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#f2c8cb] bg-[#fbe7e8] px-3.5 py-2.5 text-sm font-medium text-[#9c3543]"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {isRegister && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block text-xs font-bold text-ink">
                        Full Name <span className="text-rose-500">*</span>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={isAdminSetupMode ? 'Administrator Name' : 'Dr. Full Name'}
                          className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                        />
                      </label>

                      {!isAdminSetupMode && (
                        <label className="block text-xs font-bold text-ink">
                          Phone Number <span className="text-rose-500">*</span>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+880 17XX-XXXXXX"
                            className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-muted focus:border-brand focus:outline-none tabular-nums"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {tab === 'register' && !isAdminSetupMode && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs font-bold text-ink">
                          Age <span className="text-rose-500">*</span>
                          <input
                            type="number"
                            required
                            min={18}
                            max={120}
                            value={age}
                            onChange={(e) => setAge(e.target.value)}
                            placeholder="e.g., 34"
                            className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-muted focus:border-brand focus:outline-none tabular-nums"
                          />
                        </label>
                        <label className="block text-xs font-bold text-ink">
                          City <span className="text-rose-500">*</span>
                          <select
                            required
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink focus:border-brand focus:outline-none"
                          >
                            {CITIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs font-bold text-ink">
                          BMDC Reg. Number <span className="text-rose-500">*</span>
                          <input
                            type="text"
                            required
                            value={bmdc}
                            onChange={(e) => setBmdc(e.target.value)}
                            placeholder="e.g., A-58412"
                            className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-muted focus:border-brand focus:outline-none tabular-nums"
                          />
                        </label>
                        <label className="block text-xs font-bold text-ink">
                          Specialty <span className="text-rose-500">*</span>
                          <select
                            value={specialty}
                            onChange={(e) => setSpecialty(e.target.value)}
                            className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink focus:border-brand focus:outline-none"
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d.id} value={d.name}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <label className="block text-xs font-bold text-ink">
                        Hospital / Chamber
                        <input
                          type="text"
                          value={hospital}
                          onChange={(e) => setHospital(e.target.value)}
                          placeholder="e.g., MediNova Heart & Vascular Center"
                          className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                        />
                      </label>
                    </>
                  )}

                  <label className="block text-xs font-bold text-ink">
                    Email Address {isRegister && <span className="text-rose-500">*</span>}
                    <div className="mt-1.5 flex items-center gap-2.5 rounded-lg border border-line bg-white px-3 focus-within:border-brand">
                      <Mail className="w-4 h-4 text-muted shrink-0" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isAdminPortal ? 'admin@medinova.com' : 'doctor@medinova.com'}
                        className="min-h-10 w-full bg-transparent text-sm font-normal text-ink placeholder:text-muted focus:outline-none"
                      />
                    </div>
                  </label>

                  <div className={`grid grid-cols-1 ${isRegister ? 'sm:grid-cols-2' : ''} gap-3`}>
                    <label className="block text-xs font-bold text-ink">
                      Password {isRegister && <span className="text-rose-500">*</span>}
                      <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-line bg-white px-3 focus-within:border-brand">
                        {!isRegister && <Lock className="w-4 h-4 text-muted shrink-0" />}
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={isRegister ? 'Min. 8 chars' : 'Enter password'}
                          className="min-h-10 w-full bg-transparent text-sm font-normal text-ink placeholder:text-muted focus:outline-none min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="text-muted hover:text-ink cursor-pointer shrink-0"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </label>

                    {isRegister && (
                      <label className="block text-xs font-bold text-ink">
                        Confirm Password <span className="text-rose-500">*</span>
                        <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-line bg-white px-3 focus-within:border-brand">
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            className="min-h-10 w-full bg-transparent text-sm font-normal text-ink placeholder:text-muted focus:outline-none min-w-0"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            className="text-muted hover:text-ink cursor-pointer shrink-0"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </label>
                    )}
                  </div>

                  {isRegister && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Password requirements">
                      {[
                        { ok: hasMinLen, label: '8+ chars' },
                        { ok: hasUpper, label: 'Uppercase' },
                        { ok: hasLower, label: 'Lowercase' },
                        { ok: hasNumber, label: 'Number' },
                        { ok: hasSpecial, label: 'Symbol' },
                      ].map((rule) => (
                        <span
                          key={rule.label}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            rule.ok ? 'bg-[#daf3eb] text-[#11644e]' : 'bg-canvas text-muted'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {rule.label}
                        </span>
                      ))}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-1 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-[#066468] disabled:opacity-60"
                  >
                    {loading
                      ? 'Please wait...'
                      : isAdminSetupMode
                      ? 'Save Admin Account & Enter'
                      : tab === 'login'
                      ? isAdminPortal
                        ? 'Sign In to Admin Console'
                        : 'Sign In to Doctor Portal'
                      : 'Create Specialist Account'}
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {!isAdminPortal && (
                    <>
                      <div className="relative py-1">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-line" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                          <span className="bg-white px-2.5 text-muted font-medium">or</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleGoogleSignIn}
                        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-line bg-white px-4 text-sm font-bold text-ink transition-colors hover:bg-canvas disabled:opacity-60"
                      >
                        <GoogleIcon />
                        Continue with Google
                      </button>
                    </>
                  )}
                </form>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="bg-[#eef3f8] dark:bg-[#071324] min-h-[calc(100vh-72px)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-[1040px] space-y-4">
        {portalRole === 'patient' && pendingDoctor && (
          <div className="bg-white dark:bg-[#0f1b2e] border border-[#b7d3f2] dark:border-slate-700 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <DoctorAvatar src={pendingDoctor.avatar} name={pendingDoctor.name} size="md" />
              <div>
                <p className="text-xs font-bold text-[#0d9488] dark:text-[#2dd4bf] inline-flex items-center gap-1">
                  <CalendarCheck className="w-3.5 h-3.5" />
                  Sign in required to complete booking
                </p>
                <p className="font-display text-[15.5px] font-bold text-[#0b1f3a] dark:text-white">
                  {pendingDoctor.name} · {pendingDoctor.specialty}
                </p>
                <p className="text-xs text-[#556b88] dark:text-slate-400 tabular-nums">
                  {pendingDoctor.city} · Consultation Fee ৳{pendingDoctor.fee.toLocaleString()}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#124d8c] dark:text-[#60a5fa]">
              Slot selection opens right after sign-in
            </span>
          </div>
        )}

        {/* Split Sign In / Create Account Card */}
        <div className="bg-white dark:bg-[#0f1b2e] border border-[#dde7f2] dark:border-slate-700 rounded-[26px] overflow-hidden shadow-[0_24px_64px_-22px_rgba(11,31,58,0.18)] grid grid-cols-1 lg:grid-cols-12 min-h-[590px]">
          {/* Left Photographic Panel */}
          <div className="relative lg:col-span-5 min-h-[260px] lg:min-h-full overflow-hidden bg-[#dce7ee]">
            <img
              src="/images/auth_doctor_panel_1797789988507.jpg"
              alt="Smiling MediNova physician"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            {/* Top subtle scrim for Back button */}
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-slate-900/35 to-transparent pointer-events-none" />
            {/* Bottom rich blue-teal overlay */}
            <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#0b4e8a]/95 via-[#0d7c86]/72 to-transparent pointer-events-none" />

            <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-7">
              <button
                type="button"
                onClick={onBackHome}
                className="self-start inline-flex items-center gap-1.5 text-[13px] font-semibold text-white bg-slate-900/35 hover:bg-slate-900/55 backdrop-blur-xs px-3 py-1.5 rounded-full transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Home
              </button>

              <div className="space-y-2 text-white">
                <BrandMark light onClick={onBackHome} />
                <p className="font-display text-[17px] font-bold pt-1">
                  {meta.panelTitle}
                </p>
                <p className="text-[13px] text-white/90 leading-snug">
                  {isRegister ? meta.registerTagline : meta.loginTagline}
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-7 sm:p-10 lg:px-12 flex flex-col justify-center">
            <div className="w-full max-w-[440px] mx-auto space-y-5">
              {/* Header */}
              <div className="space-y-1.5">
                <div className="mb-3">
                  <BrandCrossIcon />
                </div>
                <h1 className="font-display text-[28px] font-extrabold text-[#0b1f3a] dark:text-white tracking-[-0.025em] leading-tight">
                  {isRegister ? meta.registerTitle : meta.loginTitle}
                </h1>
                <p className="text-[13.5px] text-[#5c7290] dark:text-slate-400">
                  {isRegister ? meta.registerSub : meta.loginSub}
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-[13px] text-rose-700 dark:text-rose-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {isRegister && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3.5 py-2.5 text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none focus:border-[#124d8c]"
                      />
                    </div>

                    {!isAdminSetupMode && (
                      <div className="space-y-1">
                        <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                          Phone Number <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3 py-2.5 focus-within:border-[#124d8c]">
                          <Phone className="w-3.5 h-3.5 text-[#0d9488] shrink-0" />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+880 17XX-XXXXXX"
                            className="w-full bg-transparent text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none tabular-nums min-w-0"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {tab === 'register' && !isAdminSetupMode && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                        Age <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="e.g., 28"
                        className="w-full rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3.5 py-2.5 text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none focus:border-[#124d8c] tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                        City <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3 py-2.5">
                        <MapPin className="w-3.5 h-3.5 text-[#647b99] shrink-0" />
                        <select
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full bg-transparent text-[13.5px] text-[#0b1f3a] dark:text-slate-200 focus:outline-none"
                        >
                          {CITIES.map((c) => (
                            <option key={c} value={c} className="bg-white dark:bg-[#0f1b2e]">
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'register' && (
                  <div className="space-y-1">
                    <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                      Profile Image URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://i.ibb.co/..."
                      className="w-full rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3.5 py-2.5 text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none focus:border-[#124d8c]"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                    Email Address {isRegister && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="flex items-center gap-2.5 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3.5 py-2.5 focus-within:border-[#124d8c]">
                    <Mail className="w-4 h-4 text-[#8ea1b8] shrink-0" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isRegister ? 'name@example.com' : 'Enter your email'}
                      className="w-full bg-transparent text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${isRegister ? 'sm:grid-cols-2' : ''} gap-3`}>
                  <div className="space-y-1">
                    <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                      Password {isRegister && <span className="text-rose-500">*</span>}
                    </label>
                    <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3 py-2.5 focus-within:border-[#124d8c]">
                      {!isRegister && <Lock className="w-4 h-4 text-[#8ea1b8] shrink-0" />}
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isRegister ? 'Min. 8 chars, A-Z, a-z, 0-9 & symbol' : 'Enter your password'}
                        className="w-full bg-transparent text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none min-w-0"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="text-[#7c90ac] hover:text-[#0b1f3a] dark:hover:text-white cursor-pointer shrink-0"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {isRegister && (
                    <div className="space-y-1">
                      <label className="text-[12px] font-semibold text-[#233a59] dark:text-slate-300">
                        Confirm Password <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 px-3 py-2.5 focus-within:border-[#124d8c]">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full bg-transparent text-[13.5px] text-[#0b1f3a] dark:text-white placeholder:text-[#8ea1b8] focus:outline-none min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                          className="text-[#7c90ac] hover:text-[#0b1f3a] dark:hover:text-white cursor-pointer shrink-0"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {!isRegister && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[12px] font-semibold text-[#1565f5] dark:text-[#60a5fa] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                {isRegister && (
                  <div className="pt-1 pb-0.5">
                    <ul className="space-y-2.5" aria-label="Password requirements">
                      {[
                        { ok: hasMinLen, prefix: 'At least', strong: '8 characters' },
                        { ok: hasUpper, prefix: 'At least', strong: '1 uppercase letter' },
                        { ok: hasLower, prefix: 'At least', strong: '1 lowercase letter' },
                        { ok: hasNumber, prefix: 'At least', strong: '1 number' },
                        { ok: hasSpecial, prefix: 'At least', strong: '1 special character' },
                      ].map((rule) => (
                        <li key={rule.strong} className="flex items-center">
                          <span className="flex items-center shrink-0 mr-2.5" aria-hidden="true">
                            <span
                              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-colors ${
                                rule.ok
                                  ? 'bg-emerald-600 shadow-[0_2px_5px_rgba(5,150,105,0.35)]'
                                  : 'bg-[#0c4f8c] dark:bg-[#2563eb] shadow-[0_2px_4px_rgba(12,79,140,0.35)]'
                              }`}
                            >
                              {rule.ok && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                            </span>
                            <span
                              className={`w-7 h-[1.5px] transition-colors ${
                                rule.ok
                                  ? 'bg-emerald-600/75'
                                  : 'bg-[#0c4f8c]/70 dark:bg-[#3b82f6]/75'
                              }`}
                            />
                          </span>
                          <span
                            className={`text-[13px] leading-tight transition-colors ${
                              rule.ok
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-[#242c38] dark:text-slate-200'
                            }`}
                          >
                            {rule.prefix} <strong className="font-bold">{rule.strong}</strong>
                          </span>
                        </li>
                      ))}
                    </ul>
                    {confirmPassword.length > 0 && password !== confirmPassword && (
                      <p className="mt-2 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                        Passwords do not match.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-gradient-to-r from-[#1a68b4] via-[#1783a3] to-[#1a8a9c] hover:from-[#155a9c] hover:to-[#137484] disabled:opacity-60 text-white text-[14px] font-semibold transition-all inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(23,131,163,0.55)] cursor-pointer mt-1"
                >
                  {loading
                    ? 'Please wait...'
                    : isAdminSetupMode
                    ? 'Save Admin Account & Enter'
                    : tab === 'login'
                    ? 'Log In'
                    : 'Create Account'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-full bg-white dark:bg-[#0b1629] border border-[#d6e1ee] dark:border-slate-700 hover:border-[#0d9488] text-[13.5px] font-semibold text-[#1c3554] dark:text-white flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <GoogleIcon />
                  Continue with Google
                </button>

                <p className="text-center text-[12.5px] text-[#5c7290] dark:text-slate-400 pt-1">
                  {tab === 'login' ? (
                    <>
                      Don’t have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchTab('register')}
                        className="font-bold text-[#1565f5] dark:text-[#60a5fa] hover:underline cursor-pointer"
                      >
                        Sign Up
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchTab('login')}
                        className="font-bold text-[#1565f5] dark:text-[#60a5fa] hover:underline cursor-pointer"
                      >
                        Log In
                      </button>
                    </>
                  )}
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
