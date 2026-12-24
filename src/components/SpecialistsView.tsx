import { useEffect, useState } from 'react';
import {
  Bookmark,
  Calendar,
  MapPin,
  Search,
  Star,
  Video,
  Building2,
} from 'lucide-react';
import { CITIES, DEPARTMENTS } from '../data/mockData';
import { apiRequest, DoctorQueryResult } from '../lib/api';
import { ConsultationMode, Doctor } from '../types/telehealth';
import { DoctorAvatar } from './DoctorAvatar';

interface SpecialistsViewProps {
  doctors?: Doctor[];
  initialQuery: string;
  initialCity: string;
  initialDepartmentId: string;
  initialMode?: 'all' | ConsultationMode;
  savedDoctorIds: string[];
  onToggleSave: (doctorId: string) => void;
  onBookDoctor: (doctor: Doctor) => void;
}

export function SpecialistsView({
  doctors = [],
  initialQuery,
  initialCity,
  initialDepartmentId,
  initialMode = 'all',
  savedDoctorIds,
  onToggleSave,
  onBookDoctor,
}: SpecialistsViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [city, setCity] = useState(initialCity);
  const [departmentId, setDepartmentId] = useState(initialDepartmentId);
  const [mode, setMode] = useState<'all' | ConsultationMode>(initialMode);
  const [minFee, setMinFee] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'fee-low' | 'experience'>('rating');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<Doctor[]>(doctors);
  const [total, setTotal] = useState(doctors.length);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city) params.set('city', city);
    if (departmentId) params.set('departmentId', departmentId);
    if (mode !== 'all') params.set('mode', mode);
    if (minFee) params.set('minFee', minFee);
    if (maxFee) params.set('maxFee', maxFee);
    params.set('sort', sortBy);
    params.set('page', String(page));
    params.set('limit', '6');

    apiRequest<DoctorQueryResult>(`/api/doctors?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setResults(res.items);
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      })
      .catch(() => {
        if (!active) return;
        const q = query.trim().toLowerCase();
        const minN = Number(minFee) || 0;
        const maxN = Number(maxFee) || Number.MAX_SAFE_INTEGER;
        const fallback = doctors
          .filter((doc) => {
            const matchQuery =
              !q ||
              doc.name.toLowerCase().includes(q) ||
              doc.specialty.toLowerCase().includes(q) ||
              doc.hospital.toLowerCase().includes(q) ||
              doc.about.toLowerCase().includes(q);
            const matchCity = !city || doc.city.toLowerCase() === city.toLowerCase();
            const matchDept = !departmentId || doc.departmentId === departmentId;
            const matchMode = mode === 'all' || doc.modes.includes(mode);
            const matchFee = doc.fee >= minN && doc.fee <= maxN;
            return matchQuery && matchCity && matchDept && matchMode && matchFee;
          })
          .sort((a, b) => {
            if (sortBy === 'fee-low') return a.fee - b.fee;
            if (sortBy === 'experience') return b.experienceYears - a.experienceYears;
            return b.rating - a.rating;
          });
        setResults(fallback);
        setTotal(fallback.length);
        setTotalPages(1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, city, departmentId, mode, minFee, maxFee, sortBy, page, doctors]);

  const filteredDoctors = results;

  const clearFilters = () => {
    setQuery('');
    setCity('');
    setDepartmentId('');
    setMode('all');
    setMinFee('');
    setMaxFee('');
    setPage(1);
  };

  return (
    <div className="bg-[#f6f9ff] dark:bg-[#0b1220] min-h-[calc(100vh-72px)] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2">
          <p className="text-[12.5px] font-semibold text-[#1b52a4] dark:text-[#60a5fa]">
            Specialist Directory
          </p>
          <h1 className="font-display text-[32px] font-extrabold tracking-[-0.025em] text-[#0f213d] dark:text-white">
            Find Verified Specialists
          </h1>
          <p className="text-[15px] text-[#536885] dark:text-slate-400">
            Filter by clinical department, city, or consultation mode and book guaranteed slots directly.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white dark:bg-[#111b2e] border border-[#dce6f4] dark:border-slate-800 rounded-2xl p-4 card-surface grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-4 flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#f5f8fe] dark:bg-[#0b1220] border border-[#e2ebf6] dark:border-slate-700">
            <Search className="w-4 h-4 text-[#647a98] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Doctor, specialty, or hospital"
              className="w-full bg-transparent text-sm text-[#0f213d] dark:text-white placeholder:text-[#7c90ac] focus:outline-none"
            />
          </div>

          <select
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by department"
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-[#f5f8fe] dark:bg-[#0b1220] border border-[#e2ebf6] dark:border-slate-700 text-sm text-[#0f213d] dark:text-slate-200 focus:outline-none focus:border-[#1b52a4]"
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by city"
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-[#f5f8fe] dark:bg-[#0b1220] border border-[#e2ebf6] dark:border-slate-700 text-sm text-[#0f213d] dark:text-slate-200 focus:outline-none focus:border-[#1b52a4]"
          >
            <option value="">All Cities</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as 'all' | ConsultationMode);
              setPage(1);
            }}
            aria-label="Filter by consultation mode"
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-[#f5f8fe] dark:bg-[#0b1220] border border-[#e2ebf6] dark:border-slate-700 text-sm text-[#0f213d] dark:text-slate-200 focus:outline-none focus:border-[#1b52a4]"
          >
            <option value="all">Any Mode</option>
            <option value="Online Video">Online Video</option>
            <option value="In-Person">In-Person</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'rating' | 'fee-low' | 'experience');
              setPage(1);
            }}
            aria-label="Sort doctors"
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-[#f5f8fe] dark:bg-[#0b1220] border border-[#e2ebf6] dark:border-slate-700 text-sm text-[#0f213d] dark:text-slate-200 focus:outline-none focus:border-[#1b52a4]"
          >
            <option value="rating">Top Rated</option>
            <option value="fee-low">Lowest Fee</option>
            <option value="experience">Most Experienced</option>
          </select>
        </div>

        {/* Results Meta + Fee Range Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#526784] dark:text-slate-400 tabular-nums">
              {loading ? (
                'Searching verified specialists...'
              ) : (
                <>
                  Showing <strong className="text-[#0f213d] dark:text-white">{total}</strong> verified specialists
                </>
              )}
            </span>
            <div className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-[#526784] dark:text-slate-400 font-medium">Fee (৳):</span>
              <input
                type="number"
                min={0}
                value={minFee}
                onChange={(e) => {
                  setMinFee(e.target.value);
                  setPage(1);
                }}
                placeholder="Min"
                aria-label="Minimum consultation fee"
                className="w-20 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111b2e] border border-[#d6e4f4] dark:border-slate-700 text-xs focus:outline-none focus:border-[#0d9488]"
              />
              <span className="text-slate-400">–</span>
              <input
                type="number"
                min={0}
                value={maxFee}
                onChange={(e) => {
                  setMaxFee(e.target.value);
                  setPage(1);
                }}
                placeholder="Max"
                aria-label="Maximum consultation fee"
                className="w-20 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111b2e] border border-[#d6e4f4] dark:border-slate-700 text-xs focus:outline-none focus:border-[#0d9488]"
              />
            </div>
          </div>
          {(query || city || departmentId || mode !== 'all' || minFee || maxFee) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#1b52a4] dark:text-[#60a5fa] font-semibold hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Doctor Grid */}
        {filteredDoctors.length === 0 ? (
          <div className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <h3 className="font-display text-lg font-bold text-[#0f213d] dark:text-white">
              No matching specialists found
            </h3>
            <p className="text-sm text-[#586d8a] dark:text-slate-400">
              Try broadening your search keyword or clearing the city/department filter.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl bg-[#1b52a4] text-white text-sm font-semibold hover:bg-[#174389] cursor-pointer"
            >
              Show All Specialists
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredDoctors.map((doc) => {
              const saved = savedDoctorIds.includes(doc.id);
              return (
                <article
                  key={doc.id}
                  className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface flex flex-col gap-5"
                >
                  <div className="flex items-start gap-4">
                    <DoctorAvatar src={doc.avatar} name={doc.name} size="xl" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-display text-[19px] font-bold text-[#0f213d] dark:text-white truncate">
                            {doc.name}
                          </h2>
                          <p className="text-[13px] font-semibold text-[#1b52a4] dark:text-[#60a5fa]">
                            {doc.specialty} · {doc.experienceYears} yrs exp.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleSave(doc.id)}
                          aria-label={saved ? 'Remove saved doctor' : 'Save doctor'}
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                            saved
                              ? 'bg-[#eff5ff] dark:bg-[#1b2944] border-[#1b52a4] text-[#1b52a4] dark:text-[#60a5fa]'
                              : 'border-[#e0eaf6] dark:border-slate-700 text-[#647a98] hover:text-[#1b52a4]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <p className="text-[12.5px] text-[#586d8a] dark:text-slate-400 mt-1">
                        {doc.credentials}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#4d627f] dark:text-slate-300 mt-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#1b3658] dark:text-slate-200">
                          <Building2 className="w-3.5 h-3.5 text-[#0d9488] shrink-0" />
                          Chamber: {doc.hospital}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#7c90ac] shrink-0" />
                          {doc.city}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#b45309] dark:text-amber-400 font-semibold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {doc.rating.toFixed(1)} ({doc.reviewCount})
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[13.5px] text-[#506480] dark:text-slate-400 leading-relaxed">
                    {doc.about}
                  </p>

                  <div className="pt-4 border-t border-[#ebf1f9] dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3 text-[12px] text-[#556b88] dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#1b52a4] dark:text-[#60a5fa]" />
                          Next: {doc.nextAvailable}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Video className="w-3.5 h-3.5" />
                          Video
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" />
                          Clinic
                        </span>
                      </div>
                      <p className="text-[16px] font-extrabold text-[#0f213d] dark:text-white tabular-nums">
                        ৳{doc.fee.toLocaleString()}{' '}
                        <span className="text-xs font-normal text-[#647a98] dark:text-slate-400">
                          / visit · Follow-up ৳{doc.followUpFee}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onBookDoctor(doc)}
                      className="px-5 py-2.5 rounded-xl bg-[#1b52a4] hover:bg-[#174389] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Inspect Slots &amp; Book
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl border border-[#d6e4f4] dark:border-slate-700 bg-white dark:bg-[#111b2e] text-sm font-semibold text-[#0f213d] dark:text-slate-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>
            <span className="text-sm text-[#526784] dark:text-slate-400 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-4 py-2 rounded-xl border border-[#d6e4f4] dark:border-slate-700 bg-white dark:bg-[#111b2e] text-sm font-semibold text-[#0f213d] dark:text-slate-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
