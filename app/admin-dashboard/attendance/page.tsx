
import Link from "next/link";
import {
  CalendarCheck,
  GraduationCap,
  Users,
  ChartNoAxesCombined,
  ArrowRight,
} from "lucide-react";

const modules = [
  {
    title: "Student Attendance",
    description:
      "Mark daily attendance by class, manage absences, and review student records.",
    href: "/admin-dashboard/attendance/students",
    icon: GraduationCap,
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Staff Attendance",
    description:
      "Track staff presence, late arrivals, leave, and clock-in or clock-out times.",
    href: "/admin-dashboard/attendance/staff",
    icon: Users,
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Attendance Reports",
    description:
      "Review attendance summaries, individual histories, and date-based records.",
    href: "/admin-dashboard/attendance/reports",
    icon: ChartNoAxesCombined,
    color: "bg-amber-50 text-amber-700",
  },
];

export default function AttendanceDashboardPage() {
  return (
    <main className="min-h-screen bg-[#f6f8f7] p-4 text-slate-800 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-2xl bg-[#104b32] p-3 text-white">
            <CalendarCheck size={28} />
          </div>

          <div>
            <p className="text-sm font-medium text-emerald-700">
              DEENWAY ISLAMIC SCHOOL
            </p>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Attendance Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage student and staff attendance from one place.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <Link
                key={module.href}
                href={module.href}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${module.color}`}>
                    <Icon size={25} />
                  </div>
                  <ArrowRight
                    size={20}
                    className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-700"
                  />
                </div>

                <h2 className="text-lg font-bold">{module.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {module.description}
                </p>

                <p className="mt-6 text-sm font-semibold text-emerald-800">
                  Open module →
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
