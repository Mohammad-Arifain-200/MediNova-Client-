import { useCallback, useEffect, useState } from 'react';
import {
  apiRequest,
  AuthUser,
  clearAuthToken,
  DoctorQueryResult,
  EnrichedAppointment,
  PaymentRecord,
} from './lib/api';
import { useLiveSync } from './lib/liveSync';
import { DEPARTMENTS, DOCTORS } from './data/mockData';
import { AppRoute, ConsultationMode, Department, Doctor, UserRole } from './types/telehealth';
import { AboutView } from './components/AboutView';
import { AdminPortalView } from './components/AdminPortalView';
import { AssistantView } from './components/AssistantView';
import { BookingModal } from './components/BookingModal';
import { ContactView } from './components/ContactView';
import { DepartmentsView } from './components/DepartmentsView';
import { DoctorPortalView } from './components/DoctorPortalView';
import { FloatingAiButton } from './components/FloatingAiButton';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { HowItWorksView } from './components/HowItWorksView';
import { LoginPageView } from './components/LoginPageView';
import { PatientPortalView } from './components/PatientPortalView';
import { SpecialistsView } from './components/SpecialistsView';
import { useToast } from './components/ToastProvider';
import { VideoConsultModal } from './components/VideoConsultModal';

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  home: '/',
  specialists: '/specialists',
  departments: '/departments',
  'how-it-works': '/how-it-works',
  assistant: '/assistant',
  about: '/about',
  contact: '/contact',
  login: '/login',
  'doctor-login': '/doctor/login',
  'admin-login': '/admin/login',
  patient: '/patient',
  doctor: '/doctor',
  admin: '/admin',
};

function parseRouteString(raw: string): AppRoute | null {
  const withoutQuery = raw.split('?')[0] || '';
  const cleaned = withoutQuery.replace(/^[#/]+|\/+$/g, '').toLowerCase();
  if (!cleaned) return null;
  if (cleaned === 'patient/login' || cleaned === 'patient-login' || cleaned === 'login') return 'login';
  if (cleaned === 'doctor/login' || cleaned === 'doctor-login') return 'doctor-login';
  if (cleaned === 'admin/login' || cleaned === 'admin-login') return 'admin-login';
  if (cleaned === 'dashboard/patient' || cleaned === 'patient') return 'patient';
  if (
    cleaned === 'dashboard/operator' ||
    cleaned === 'dashboard/doctor' ||
    cleaned === 'operator' ||
    cleaned === 'doctor'
  ) {
    return 'doctor';
  }
  if (cleaned === 'dashboard/admin' || cleaned === 'admin') return 'admin';
  if (
    cleaned === 'home' ||
    cleaned === 'specialists' ||
    cleaned === 'departments' ||
    cleaned === 'how-it-works' ||
    cleaned === 'assistant' ||
    cleaned === 'about' ||
    cleaned === 'contact'
  ) {
    return cleaned;
  }
  return null;
}

function getInitialRoute(): AppRoute {
  const param = new URLSearchParams(window.location.search).get('preview-route') || '';
  return (
    parseRouteString(param) ||
    parseRouteString(window.location.hash) ||
    parseRouteString(window.location.pathname) ||
    'home'
  );
}

export default function App() {
  const { showToast } = useToast();
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [isDark, setIsDark] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [doctors, setDoctors] = useState<Doctor[]>(DOCTORS);
  const [departments, setDepartments] = useState<Department[]>(DEPARTMENTS);
  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [savedDoctorIds, setSavedDoctorIds] = useState<string[]>([]);

  const [filterQuery, setFilterQuery] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterDeptId, setFilterDeptId] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | ConsultationMode>('all');

  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null);
  const [payingAppointment, setPayingAppointment] = useState<EnrichedAppointment | null>(null);
  const [pendingBookingDoctor, setPendingBookingDoctor] = useState<Doctor | null>(null);
  const [videoSession, setVideoSession] = useState<{
    title: string;
    subtitle: string;
    avatar?: string;
  } | null>(null);

  const role: UserRole = user?.role ?? 'guest';
  const userName = user?.name ?? '';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Keep route synced when users paste/click hash links or press Back/Forward
  useEffect(() => {
    const syncRouteFromUrl = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('hashchange', syncRouteFromUrl);
    window.addEventListener('popstate', syncRouteFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromUrl);
      window.removeEventListener('popstate', syncRouteFromUrl);
    };
  }, []);

  const loadDoctors = useCallback(async () => {
    try {
      const res = await apiRequest<DoctorQueryResult>('/api/doctors?limit=200');
      if (Array.isArray(res.items) && res.items.length > 0) {
        setDoctors(res.items);
      }
    } catch {
      // Retain seeded fallback cards if API is temporarily unavailable during boot
    }
  }, []);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: Department[] }>('/api/departments');
      if (Array.isArray(res.items) && res.items.length > 0) {
        setDepartments(res.items);
      }
    } catch {
      // Retain seeded fallback departments
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: EnrichedAppointment[] }>('/api/appointments');
      if (Array.isArray(res.items)) {
        setAppointments(res.items);
      }
    } catch {
      setAppointments([]);
    }
  }, []);

  // Restore session cookie + live doctors/departments catalog on boot
  useEffect(() => {
    let active = true;
    loadDoctors();
    loadDepartments();

    apiRequest<{ user: AuthUser }>('/api/auth/me')
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setSavedDoctorIds(res.user.savedDoctorIds ?? []);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setSavedDoctorIds([]);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
    };
  }, [loadDoctors, loadDepartments]);

  // Real-time SSE live sync across Admin, Doctor, and Patient portals
  useLiveSync(['doctors', 'departments', 'slots', 'appointments', 'payments', 'users'], () => {
    loadDoctors();
    loadDepartments();
    if (user) {
      loadAppointments();
      apiRequest<{ user: AuthUser }>('/api/auth/me')
        .then((res) => {
          setUser(res.user);
          setSavedDoctorIds(res.user.savedDoctorIds ?? []);
        })
        .catch(() => {});
    }
  });

  // Keep appointments synced with current authenticated session
  useEffect(() => {
    if (user) {
      loadAppointments();
    } else {
      setAppointments([]);
    }
  }, [user, loadAppointments]);

  const navigate = (nextRoute: AppRoute) => {
    let resolved: AppRoute = nextRoute;
    if (nextRoute === 'patient' && role !== 'patient') resolved = 'login';
    if (nextRoute === 'doctor' && role !== 'doctor') resolved = 'doctor-login';
    if (nextRoute === 'admin' && role !== 'admin') resolved = 'admin-login';

    setRoute(resolved);
    const targetUrl = ROUTE_TO_PATH[resolved];
    if (window.location.pathname !== targetUrl || window.location.hash) {
      window.history.pushState(null, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Enforce patient login whenever a guest clicks View & Book / Book Slot
  const handleRequestBookDoctor = (doc: Doctor) => {
    if (role !== 'patient') {
      setPendingBookingDoctor(doc);
      showToast('Please sign in to your Patient account to book a slot.', 'info');
      navigate('login');
      return;
    }
    setBookingDoctor(doc);
  };

  const handleSearchFromHome = (
    query: string,
    city: string,
    mode: 'all' | ConsultationMode = 'all'
  ) => {
    setFilterQuery(query);
    setFilterCity(city);
    setFilterDeptId('');
    setFilterMode(mode);
    navigate('specialists');
  };

  const handleSelectDepartment = (departmentId: string) => {
    setFilterDeptId(departmentId);
    setFilterQuery('');
    setFilterCity('');
    setFilterMode('all');
    navigate('specialists');
  };

  const handleToggleSave = async (doctorId: string) => {
    if (!user) {
      showToast('Sign in to save specialists to your care list.', 'info');
      navigate('login');
      return;
    }
    try {
      const res = await apiRequest<{ savedDoctorIds: string[] }>(
        `/api/profile/saved-doctors/${encodeURIComponent(doctorId)}`,
        { method: 'POST' }
      );
      setSavedDoctorIds(res.savedDoctorIds);
      setUser((prev) => (prev ? { ...prev, savedDoctorIds: res.savedDoctorIds } : prev));
      const added = res.savedDoctorIds.includes(doctorId);
      showToast(added ? 'Specialist saved to your list.' : 'Specialist removed from saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update saved list.', 'error');
    }
  };

  const handleBookingConfirmed = (newApt: EnrichedAppointment, _payment: PaymentRecord) => {
    setAppointments((prev) => [newApt, ...prev.filter((a) => a.id !== newApt.id)]);
    loadDoctors();
  };

  const handlePayAppointment = (apt: EnrichedAppointment) => {
    const matchedDoc = doctors.find((d) => d.id === apt.doctorId) ?? doctors[0];
    if (!matchedDoc) return;
    setPayingAppointment(apt);
    setBookingDoctor(matchedDoc);
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    try {
      const res = await apiRequest<{ appointment: EnrichedAppointment }>(
        `/api/appointments/${encodeURIComponent(appointmentId)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: 'Cancelled' }),
        }
      );
      setAppointments((prev) =>
        prev.map((apt) => (apt.id === appointmentId ? { ...apt, ...res.appointment } : apt))
      );
      loadDoctors();
      if (res.appointment.paymentStatus === 'Refunded') {
        showToast(
          `Appointment cancelled. Full refund (৳${(res.appointment.refundAmount ?? res.appointment.fee).toLocaleString()}) issued.`,
          'success'
        );
      } else {
        showToast('Appointment cancelled and slot released.', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not cancel appointment.', 'error');
    }
  };

  const handleAuthenticate = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setSavedDoctorIds(authenticatedUser.savedDoctorIds ?? []);

    if (authenticatedUser.role === 'patient' && pendingBookingDoctor) {
      const doctorToOpen = pendingBookingDoctor;
      setPendingBookingDoctor(null);
      setRoute('specialists');
      window.history.replaceState(null, '', ROUTE_TO_PATH.specialists);
      setBookingDoctor(doctorToOpen);
      return;
    }

    const target: AppRoute =
      authenticatedUser.role === 'admin'
        ? 'admin'
        : authenticatedUser.role === 'doctor'
        ? 'doctor'
        : 'patient';
    setRoute(target);
    window.history.replaceState(null, '', ROUTE_TO_PATH[target]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session state regardless of transient network error
    }
    clearAuthToken();
    setUser(null);
    setSavedDoctorIds([]);
    setAppointments([]);
    setPendingBookingDoctor(null);
    showToast('Signed out successfully.', 'info');
    navigate('home');
  };

  const handleUserUpdated = (updated: AuthUser) => {
    setUser(updated);
    setSavedDoctorIds(updated.savedDoctorIds ?? []);
  };

  const isAuthScreen = route === 'login' || route === 'doctor-login' || route === 'admin-login';
  const isDedicatedPortalChrome =
    route === 'doctor-login' ||
    route === 'admin-login' ||
    route === 'doctor' ||
    route === 'admin';

  return (
    <div
      className={
        isDedicatedPortalChrome
          ? 'min-h-screen bg-canvas text-ink'
          : 'min-h-screen flex flex-col bg-[#f4f8fc] dark:bg-[#08111f] text-[#0b1f3a] dark:text-slate-100 transition-colors'
      }
    >
      {!isDedicatedPortalChrome && (
        <Header
          route={route}
          onNavigate={navigate}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          role={role}
          userName={userName}
          onSignOut={handleSignOut}
        />
      )}

      <main className={isDedicatedPortalChrome ? 'min-h-screen' : 'flex-1'}>
        {route === 'home' && (
          <HomeView
            doctors={doctors}
            departments={departments}
            onNavigate={navigate}
            onSearch={handleSearchFromHome}
            onSelectDepartment={handleSelectDepartment}
            onBookDoctor={handleRequestBookDoctor}
            savedDoctorIds={savedDoctorIds}
            onToggleSave={handleToggleSave}
          />
        )}

        {route === 'specialists' && (
          <SpecialistsView
            key={`${filterQuery}-${filterCity}-${filterDeptId}-${filterMode}`}
            doctors={doctors}
            initialQuery={filterQuery}
            initialCity={filterCity}
            initialDepartmentId={filterDeptId}
            initialMode={filterMode}
            savedDoctorIds={savedDoctorIds}
            onToggleSave={handleToggleSave}
            onBookDoctor={handleRequestBookDoctor}
          />
        )}

        {route === 'departments' && (
          <DepartmentsView
            departments={departments}
            doctors={doctors}
            onSelectDepartment={handleSelectDepartment}
          />
        )}

        {route === 'how-it-works' && <HowItWorksView onNavigate={navigate} />}

        {route === 'about' && <AboutView onNavigate={navigate} />}

        {route === 'contact' && <ContactView />}

        {route === 'assistant' && (
          <AssistantView
            isAuthenticated={Boolean(user && role === 'patient')}
            userPhone={user?.phone}
            onBookDoctor={handleRequestBookDoctor}
            onSelectDepartment={handleSelectDepartment}
            onNavigate={navigate}
            onAppointmentBooked={(apt) => {
              setAppointments((prev) => [apt, ...prev.filter((a) => a.id !== apt.id)]);
              loadDoctors();
            }}
            onPayAppointment={handlePayAppointment}
          />
        )}

        {/* Strictly Isolated Login Portals */}
        {route === 'login' && (
          <LoginPageView
            portalRole="patient"
            pendingDoctor={pendingBookingDoctor}
            onBackHome={() => {
              setPendingBookingDoctor(null);
              navigate('home');
            }}
            onAuthenticate={handleAuthenticate}
          />
        )}

        {route === 'doctor-login' && (
          <LoginPageView
            portalRole="doctor"
            pendingDoctor={null}
            onBackHome={() => navigate('home')}
            onAuthenticate={handleAuthenticate}
          />
        )}

        {route === 'admin-login' && (
          <LoginPageView
            portalRole="admin"
            pendingDoctor={null}
            onBackHome={() => navigate('home')}
            onAuthenticate={handleAuthenticate}
          />
        )}

        {/* Guarded Isolated Portals */}
        {route === 'patient' &&
          (!authReady ? (
            <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#556b88] dark:text-slate-400">
              Restoring your patient session...
            </div>
          ) : user && role === 'patient' ? (
            <PatientPortalView
              user={user}
              doctors={doctors}
              appointments={appointments}
              savedDoctorIds={savedDoctorIds}
              onCancelAppointment={handleCancelAppointment}
              onJoinVideo={(apt) =>
                setVideoSession({
                  title: apt.doctorName,
                  subtitle: `${apt.specialty} · Token ${apt.tokenNumber}`,
                  avatar: apt.doctorAvatar,
                })
              }
              onBookDoctor={handleRequestBookDoctor}
              onPayAppointment={handlePayAppointment}
              onRefreshAppointments={loadAppointments}
              onToggleSave={handleToggleSave}
              onUserUpdated={handleUserUpdated}
              onNavigate={navigate}
            />
          ) : (
            <LoginPageView
              portalRole="patient"
              pendingDoctor={pendingBookingDoctor}
              onBackHome={() => navigate('home')}
              onAuthenticate={handleAuthenticate}
            />
          ))}

        {route === 'doctor' &&
          (!authReady ? (
            <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#556b88] dark:text-slate-400">
              Restoring your specialist session...
            </div>
          ) : user && role === 'doctor' ? (
            <DoctorPortalView
              user={user}
              doctors={doctors}
              onStartVideoForQueue={(patientName) =>
                setVideoSession({
                  title: patientName,
                  subtitle: 'Online Video Consultation Queue',
                })
              }
              onDoctorsRefresh={loadDoctors}
              onUserUpdated={handleUserUpdated}
              onGoHome={() => navigate('home')}
              onSignOut={handleSignOut}
            />
          ) : (
            <LoginPageView
              portalRole="doctor"
              pendingDoctor={null}
              onBackHome={() => navigate('home')}
              onAuthenticate={handleAuthenticate}
            />
          ))}

        {route === 'admin' &&
          (!authReady ? (
            <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#556b88] dark:text-slate-400">
              Restoring your administrator session...
            </div>
          ) : user && role === 'admin' ? (
            <AdminPortalView
              user={user}
              appointments={appointments}
              onDoctorsRefresh={loadDoctors}
              onGoHome={() => navigate('home')}
              onSignOut={handleSignOut}
            />
          ) : (
            <LoginPageView
              portalRole="admin"
              pendingDoctor={null}
              onBackHome={() => navigate('home')}
              onAuthenticate={handleAuthenticate}
            />
          ))}
      </main>

      {!isDedicatedPortalChrome && <Footer onNavigate={navigate} />}

      {/* Compact Floating AI Guide Button */}
      {route !== 'assistant' && !isAuthScreen && !isDedicatedPortalChrome && (
        <FloatingAiButton
          isAuthenticated={Boolean(user && role === 'patient')}
          userPhone={user?.phone}
          onNavigate={navigate}
          onBookDoctor={handleRequestBookDoctor}
          onAppointmentBooked={(apt) => {
            setAppointments((prev) => [apt, ...prev.filter((a) => a.id !== apt.id)]);
            loadDoctors();
          }}
          onPayAppointment={handlePayAppointment}
        />
      )}

      {bookingDoctor && user && (
        <BookingModal
          doctor={bookingDoctor}
          patientName={user.name}
          patientPhone={user.phone}
          existingAppointment={payingAppointment}
          onClose={() => {
            setBookingDoctor(null);
            setPayingAppointment(null);
          }}
          onConfirmed={handleBookingConfirmed}
          onGoToPortal={() => navigate('patient')}
        />
      )}

      {videoSession && (
        <VideoConsultModal
          title={videoSession.title}
          subtitle={videoSession.subtitle}
          remoteAvatar={videoSession.avatar}
          onClose={() => setVideoSession(null)}
        />
      )}
    </div>
  );
}
