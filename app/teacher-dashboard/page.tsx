"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings,
  Users,
  UserCheck,
  Wallet,
  X,
  ArrowUpRight,
  BookMarked,
} from "lucide-react";

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  href: string;
  badge?: string;
};

const navigationGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "MAIN MENU",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/teacher-dashboard" },
      { label: "My Classes", icon: Users, href: "/teacher-dashboard/classes" },
      { label: "My Students", icon: GraduationCap, href: "/teacher-dashboard/students" },
      { label: "Subjects", icon: BookOpen, href: "/teacher-dashboard/subjects" },
    ],
  },
  {
    title: "ACADEMICS",
    items: [
      { label: "Assignments", icon: ClipboardList, href: "/teacher-dashboard/assignments" },
      { label: "Attendance", icon: UserCheck, href: "/teacher-dashboard/attendance" },
      { label: "Timetable", icon: CalendarDays, href: "/teacher-dashboard/timetable" },
      { label: "Exams & Results", icon: FileText, href: "/teacher-dashboard/exams" },
    ],
  },
  {
    title: "COMMUNICATION",
    items: [
      { label: "Announcements", icon: MessageSquare, href: "/teacher-dashboard/announcements" },
      { label: "Messages", icon: Bell, href: "/teacher-dashboard/messages", badge: "3" },
    ],
  },
];

const stats = [
  { label: "My Classes", value: "6", description: "Assigned classes", icon: Users, tone: "green" },
  { label: "My Students", value: "184", description: "Across all classes", icon: GraduationCap, tone: "blue" },
  { label: "Pending Marking", value: "27", description: "Submissions to review", icon: ClipboardList, tone: "orange" },
  { label: "Attendance", value: "94.8%", description: "This academic session", icon: UserCheck, tone: "purple" },
];

const classes = [
  { name: "Primary 4", subject: "Mathematics", students: 32, next: "09:00 AM", room: "Room 4" },
  { name: "Primary 5", subject: "Mathematics", students: 29, next: "11:00 AM", room: "Room 5" },
  { name: "Primary 6", subject: "Basic Science", students: 31, next: "01:00 PM", room: "Room 6" },
];

const assignments = [
  { title: "Fractions and Decimals", className: "Primary 5", due: "Oct 10, 2026", submissions: "24/29", status: "Active" },
  { title: "Human Body Systems", className: "Primary 6", due: "Oct 12, 2026", submissions: "19/31", status: "Active" },
  { title: "Multiplication Revision", className: "Primary 4", due: "Oct 08, 2026", submissions: "28/32", status: "Due today" },
];

const recentStudents = [
  { name: "Aisha Abdullahi", id: "DWS-2026-001", className: "Primary 4", attendance: "96%", status: "Excellent" },
  { name: "Muhammad Ibrahim", id: "DWS-2026-002", className: "Primary 5", attendance: "91%", status: "Good" },
  { name: "Fatima Sani", id: "DWS-2026-003", className: "Primary 6", attendance: "84%", status: "Needs attention" },
  { name: "Abdullahi Musa", id: "DWS-2026-004", className: "Primary 4", attendance: "98%", status: "Excellent" },
];

const toneClasses = {
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-blue-50 text-blue-700",
  purple: "bg-violet-50 text-violet-700",
  orange: "bg-orange-50 text-orange-700",
} as const;

export default function TeacherDashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [search, setSearch] = useState("");

  const filteredStudents = recentStudents.filter((student) =>
    `${student.name} ${student.id} ${student.className}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#104b32] text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white">
              <img src="/images/deenway-logo.jpg" alt="Deenway Islamic School logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-wide">DEENWAY ISLAMIC</p>
              <p className="mt-1 text-[10px] tracking-[0.2em] text-emerald-200">TEACHER PORTAL</p>
            </div>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-lg p-1 text-emerald-100 hover:bg-white/10 lg:hidden">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-7">
          {navigationGroups.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-emerald-200/50">{group.title}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.label;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => {
                        setActiveNav(item.label);
                        setSidebarOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm transition ${
                        isActive ? "bg-white font-semibold text-[#145337] shadow-sm" : "text-emerald-50/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3"><Icon size={18} strokeWidth={1.8} />{item.label}</span>
                      {item.badge && <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isActive ? "bg-emerald-100 text-emerald-700" : "bg-[#d7b75a] text-[#173d2b]"}`}>{item.badge}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          <Link
            href="/teacher-dashboard/settings"
            onClick={() => {
              setActiveNav("Settings");
              setSidebarOpen(false);
            }}
            className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
              activeNav === "Settings" ? "bg-white font-semibold text-[#145337]" : "text-emerald-50/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Settings size={18} strokeWidth={1.8} /> Settings
          </Link>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d7b75a] font-bold text-[#173d2b]">TI</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">Teacher Ibrahim</p>
              <p className="text-xs text-emerald-100/50">Mathematics Teacher</p>
            </div>
          </div>
          <button type="button" onClick={() => console.log("Connect logout here.")} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-emerald-100/60 hover:bg-white/10 hover:text-white">
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[270px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="flex h-20 items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-4">
              <button type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)} className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"><Menu size={21} /></button>
              <div>
                <p className="hidden text-xs text-slate-400 sm:block">Teacher Portal</p>
                <h1 className="text-lg font-bold text-slate-900 sm:text-xl">Dashboard</h1>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative hidden w-56 xl:block">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="search" placeholder="Search students..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-[#1b5e3f]" />
              </div>
              <button type="button" className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"><Bell size={20} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" /></button>
              <div className="hidden h-9 w-px bg-slate-200 sm:block" />
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2f0e7] text-sm font-bold text-[#145337]">TI</div>
                <div className="hidden xl:block"><p className="text-sm font-semibold text-slate-800">Teacher Ibrahim</p><p className="text-xs text-slate-400">Teacher</p></div>
                <ChevronDown size={16} className="text-slate-400" />
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <section className="relative overflow-hidden rounded-3xl bg-[#145337] px-6 py-8 sm:px-9 sm:py-10">
            <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-40 right-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-medium text-emerald-100/70">Thursday, October 8, 2026</p>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Welcome back, Teacher Ibrahim!</h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/70">Manage your classes, assignments, attendance, assessments and student progress from one place.</p>
              </div>
              <Link href="/teacher-dashboard/assignments/new" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d7b75a] px-5 py-3 text-sm font-bold text-[#173d2b] hover:bg-[#e6ca79]"><ClipboardList size={18} /> Post Assignment</Link>
            </div>
          </section>

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <article key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between"><div className={`flex h-12 w-12 items-center justify-center rounded-xl ${toneClasses[stat.tone as keyof typeof toneClasses]}`}><Icon size={23} /></div><MoreHorizontal size={20} className="text-slate-300" /></div>
                  <p className="mt-5 text-sm font-medium text-slate-500">{stat.label}</p>
                  <h3 className="mt-2 text-3xl font-bold text-slate-900">{stat.value}</h3>
                  <p className="mt-3 text-xs text-slate-400">{stat.description}</p>
                </article>
              );
            })}
          </section>

          <section className="mt-7 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
            <article className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7">
                <div><h3 className="text-lg font-bold text-slate-900">Today&apos;s Classes</h3><p className="mt-1 text-sm text-slate-400">Your teaching schedule for today</p></div>
                <Link href="/teacher-dashboard/timetable" className="text-xs font-bold text-[#145337] hover:underline">View timetable</Link>
              </div>
              <div className="divide-y divide-slate-100">
                {classes.map((item) => (
                  <div key={`${item.name}-${item.subject}`} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7f3ec] text-[#145337]"><BookOpen size={20} /></div>
                      <div><p className="font-bold text-slate-700">{item.subject}</p><p className="mt-1 text-xs text-slate-400">{item.name} · {item.students} students · {item.room}</p></div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Clock3 size={15} /> {item.next}</div>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-start justify-between"><div><h3 className="text-lg font-bold text-slate-900">Teaching Overview</h3><p className="mt-1 text-sm text-slate-400">Your current academic workload</p></div><BookMarked size={21} className="text-[#1b5e3f]" /></div>
              <div className="mt-7 space-y-5">
                {[
                  ["Classes assigned", "6", "bg-emerald-500"],
                  ["Subjects taught", "3", "bg-blue-500"],
                  ["Students present today", "171", "bg-violet-500"],
                  ["Assignments active", "8", "bg-orange-500"],
                ].map(([label, value, color]) => (
                  <div key={label}>
                    <div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-slate-600">{label}</span><span className="font-bold text-slate-800">{value}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Number(value) * 10)}%` }} /></div>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="mt-7 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7">
                <div><h3 className="text-lg font-bold text-slate-900">Assignments</h3><p className="mt-1 text-sm text-slate-400">Track your recent class assignments</p></div>
                <Link href="/teacher-dashboard/assignments" className="flex items-center gap-1 text-xs font-bold text-[#145337]">View all <ArrowUpRight size={15} /></Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-4 sm:px-7">Assignment</th><th className="px-4 py-4">Class</th><th className="px-4 py-4">Due</th><th className="px-4 py-4">Submissions</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignments.map((item) => (
                      <tr key={item.title} className="hover:bg-slate-50/50">
                        <td className="px-5 py-4 sm:px-7"><p className="font-semibold text-slate-700">{item.title}</p><p className="mt-1 text-xs text-slate-400">{item.status}</p></td>
                        <td className="px-4 py-4 text-xs text-slate-500">{item.className}</td>
                        <td className="px-4 py-4 text-xs text-slate-500">{item.due}</td>
                        <td className="px-4 py-4 text-xs font-semibold text-slate-600">{item.submissions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7">
                <div><h3 className="text-lg font-bold text-slate-900">Student Attendance</h3><p className="mt-1 text-sm text-slate-400">Students needing attention</p></div>
                <Link href="/teacher-dashboard/attendance" className="text-xs font-bold text-[#145337]">View all</Link>
              </div>
              <div className="divide-y divide-slate-100">
                {filteredStudents.slice(0, 4).map((student) => (
                  <div key={student.id} className="flex items-center justify-between gap-3 p-5">
                    <div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7f3ec] text-xs font-bold text-[#145337]">{student.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{student.name}</p><p className="mt-1 text-xs text-slate-400">{student.className}</p></div></div>
                    <div className="text-right"><p className="text-sm font-bold text-slate-700">{student.attendance}</p><p className={`mt-1 text-[10px] font-bold ${student.status === "Needs attention" ? "text-amber-600" : "text-emerald-600"}`}>{student.status}</p></div>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="mt-7">
            <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Post Assignment", description: "Give work to a class", icon: ClipboardList, href: "/teacher-dashboard/assignments/new" },
                { title: "Take Attendance", description: "Record today's attendance", icon: UserCheck, href: "/teacher-dashboard/attendance" },
                { title: "Enter Results", description: "Record student scores", icon: FileText, href: "/teacher-dashboard/exams" },
                { title: "View Timetable", description: "Check your teaching schedule", icon: CalendarDays, href: "/teacher-dashboard/timetable" },
              ].map((action) => {
                const Icon = action.icon;
                return <Link key={action.title} href={action.href} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm hover:-translate-y-0.5 hover:border-[#b7d4c1] hover:shadow-md"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e7f3ec] text-[#145337] group-hover:bg-[#145337] group-hover:text-white"><Icon size={21} /></div><div className="min-w-0"><p className="text-sm font-bold text-slate-700">{action.title}</p><p className="mt-1 text-xs text-slate-400">{action.description}</p></div><ArrowUpRight size={17} className="ml-auto shrink-0 text-slate-300 group-hover:text-[#145337]" /></Link>;
              })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
