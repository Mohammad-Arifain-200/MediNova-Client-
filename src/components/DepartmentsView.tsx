import { ArrowRight, Clock } from 'lucide-react';
import { DEPARTMENTS, DOCTORS } from '../data/mockData';
import { Department, Doctor } from '../types/telehealth';
import { DepartmentIcon } from './DepartmentIcon';
import { DoctorAvatar } from './DoctorAvatar';

interface DepartmentsViewProps {
  departments?: Department[];
  doctors?: Doctor[];
  onSelectDepartment: (departmentId: string) => void;
}

export function DepartmentsView({
  departments,
  doctors,
  onSelectDepartment,
}: DepartmentsViewProps) {
  const activeDepartments = departments && departments.length > 0 ? departments : DEPARTMENTS;
  const activeDoctors = doctors && doctors.length > 0 ? doctors : DOCTORS;

  return (
    <div className="bg-[#f6f9ff] dark:bg-[#0b1220] min-h-[calc(100vh-72px)] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-[12.5px] font-semibold text-[#1b52a4] dark:text-[#60a5fa]">
            Clinics &amp; Departments
          </p>
          <h1 className="font-display text-[32px] font-extrabold tracking-[-0.025em] text-[#0f213d] dark:text-white">
            Explore Clinical Departments
          </h1>
          <p className="text-[15px] text-[#536885] dark:text-slate-400">
            Every department connects you directly to BMDC-verified specialists with upfront pricing and both Online Video and In-Person chamber options.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeDepartments.map((dept) => {
            const deptDoctors = activeDoctors.filter((d) => d.departmentId === dept.id);
            return (
              <div
                key={dept.id}
                className="bg-white dark:bg-[#111b2e] border border-[#e0eaf6] dark:border-slate-800 rounded-2xl p-6 card-surface flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-[#edf4ff] dark:bg-[#1b2944] text-[#1b52a4] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
                        <DepartmentIcon iconKey={dept.iconKey} className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-display text-[20px] font-bold text-[#0f213d] dark:text-white">
                          {dept.name}
                        </h2>
                        <p className="text-xs text-[#556b88] dark:text-slate-400 tabular-nums">
                          {dept.feeRange} · {deptDoctors.length || dept.doctorCount}{' '}
                          {(deptDoctors.length || dept.doctorCount) === 1 ? 'verified specialist' : 'verified specialists'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-[#586d8a] dark:text-slate-400 tabular-nums shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      {dept.avgWait} avg wait
                    </span>
                  </div>

                  <p className="text-[14px] text-[#506480] dark:text-slate-400 leading-relaxed">
                    {dept.description}
                  </p>

                  <div className="text-[12.5px] text-[#556b88] dark:text-slate-400">
                    <span className="font-semibold text-[#0f213d] dark:text-slate-200">Common visits: </span>
                    {dept.commonConditions.join(' · ')}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#ebf1f9] dark:border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {deptDoctors[0] && (
                      <>
                        <DoctorAvatar src={deptDoctors[0].avatar} name={deptDoctors[0].name} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0f213d] dark:text-white truncate">
                            {deptDoctors[0].name}
                          </p>
                          <p className="text-xs text-[#586d8a] dark:text-slate-400 truncate">
                            {deptDoctors[0].hospital} · {deptDoctors[0].city}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDepartment(dept.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#eff5ff] dark:bg-[#1b2944] text-[#1b52a4] dark:text-[#60a5fa] hover:bg-[#1b52a4] hover:text-white dark:hover:bg-[#2563eb] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View Slots
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
