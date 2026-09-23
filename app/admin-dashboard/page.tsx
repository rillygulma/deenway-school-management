
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
  X,
  ArrowUpRight,
  ArrowDownRight,
  UserPlus,
  Clock,
  CheckCircle2,
  BookMarked,
} from "lucide-react";

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  href?: string;
  badge?: string;
};

const navigationGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "MAIN MENU",
    items: [
      {
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/admin-dashboard",
      },
      {
        label: "Students",
        icon: GraduationCap,
        href: "/admin-dashboard/students",
      },
      {
        label: "Teachers",
        icon: UserCheck,
        href: "/admin-dashboard/teachers",
      },
      {
        label: "Guardians",
        icon: Users,
        href: "/admin-dashboard/guardians",
      },
    ],
  },
  {
    title: "ACADEMICS",
    items: [
      {
        label: "Classes & Subjects",
        icon: BookOpen,
        href: "/admin-dashboard/classes",
      },
      {
        label: "Class Timetable",
        icon: CalendarDays,
        href: "/admin-dashboard/timetable",
      },
      {
        label: "Exam Timetable",
        icon: ClipboardList,
        href: "/admin-dashboard/exams",
      },
      {
        label: "Attendance",
        icon: UserCheck,
        href: "/admin-dashboard/attendance",
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        label: "Payments & Invoices",
        icon: Wallet,
        href: "/admin-dashboard/payments",
      },
      {
        label: "Announcements",
        icon: MessageSquare,
        href: "/admin-dashboard/announcements",
      },
      {
        label: "Complaints",
        icon: MessageSquare,
        href: "/admin-dashboard/complaints",
        badge: "4",
      },
    ],
  },
];

const stats = [
  {
    label: "Total Students",
    value: "1,248",
    change: "+12.5%",
    description: "from last session",
    icon: GraduationCap,
    tone: "green",
    trend: "up",
  },
  {
    label: "Teaching Staff",
    value: "68",
    change: "+4.2%",
    description: "from last session",
    icon: UserCheck,
    tone: "blue",
    trend: "up",
  },
  {
    label: "Total Guardians",
    value: "986",
    change: "+8.1%",
    description: "from last session",
    icon: Users,
    tone: "purple",
    trend: "up",
  },
  {
    label: "Fee Collection",
    value: "₦8.4M",
    change: "+18.4%",
    description: "from last month",
    icon: CircleDollarSign,
    tone: "orange",
    trend: "up",
  },
];

const enrollmentData = [
  { month: "Jan", value: 62 },
  { month: "Feb", value: 78 },
  { month: "Mar", value: 55 },
  { month: "Apr", value: 86 },
  { month: "May", value: 72 },
  { month: "Jun", value: 94 },
  { month: "Jul", value: 68 },
  { month: "Aug", value: 88 },
  { month: "Sep", value: 76 },
  { month: "Oct", value: 91 },
  { month: "Nov", value: 83 },
  { month: "Dec", value: 98 },
];

const classDistribution = [
  { name: "Primary 1", count: 142, percentage: 78 },
  { name: "Primary 2", count: 128, percentage: 70 },
  { name: "Primary 3", count: 156, percentage: 86 },
  { name: "Primary 4", count: 134, percentage: 74 },
  { name: "Primary 5", count: 118, percentage: 65 },
  { name: "Primary 6", count: 145, percentage: 80 },
];

const recentStudents = [
  {
    name: "Aisha Abdullahi",
    id: "DWS-2026-001",
    className: "Primary 4",
    date: "Sep 18, 2026",
    status: "Active",
  },
  {
    name: "Muhammad Ibrahim",
    id: "DWS-2026-002",
    className: "Primary 2",
    date: "Sep 17, 2026",
    status: "Active",
  },
  {
    name: "Fatima Sani",
    id: "DWS-2026-003",
    className: "Primary 5",
    date: "Sep 17, 2026",
    status: "Pending",
  },
  {
    name: "Abdullahi Musa",
    id: "DWS-2026-004",
    className: "Primary 3",
    date: "Sep 16, 2026",
    status: "Active",
  },
];

const payments = [
  {
    name: "Aisha Abdullahi",
    description: "Tuition fee",
    amount: "₦85,000",
    status: "Paid",
    initials: "AA",
  },
  {
    name: "Muhammad Ibrahim",
    description: "Uniform payment",
    amount: "₦25,000",
    status: "Paid",
    initials: "MI",
  },
  {
    name: "Fatima Sani",
    description: "Tuition fee",
    amount: "₦85,000",
    status: "Pending",
    initials: "FS",
  },
];

const toneClasses = {
  green: {
    icon: "bg-emerald-50 text-emerald-700",
    value: "text-emerald-700",
  },
  blue: {
    icon: "bg-blue-50 text-blue-700",
    value: "text-blue-700",
  },
  purple: {
    icon: "bg-violet-50 text-violet-700",
    value: "text-violet-700",
  },
  orange: {
    icon: "bg-orange-50 text-orange-700",
    value: "text-orange-700",
  },
} as const;

export default function AdminDashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [period, setPeriod] = useState("This Year");
  const [search, setSearch] = useState("");

  const filteredStudents = recentStudents.filter((student) =>
    `${student.name} ${student.id} ${student.className}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-800">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#104b32] text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white">
              <img
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-wide">
                DEENWAY ISLAMIC
              </p>
              <p className="mt-1 text-[10px] tracking-[0.2em] text-emerald-200">
                SCHOOL MANAGEMENT
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-emerald-100 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-7">
          {navigationGroups.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-emerald-200/50">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.label;

                  return (
                    <Link
                      key={item.label}
                      href={item.href ?? "#"}
                      onClick={() => {
                        setActiveNav(item.label);
                        setSidebarOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm transition ${
                        isActive
                          ? "bg-white font-semibold text-[#145337] shadow-sm"
                          : "text-emerald-50/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon size={18} strokeWidth={1.8} />
                        {item.label}
                      </span>

                      {item.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-[#d7b75a] text-[#173d2b]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mb-7">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-emerald-200/50">
              SYSTEM
            </p>

            <Link
              href="/admin-dashboard/settings"
              onClick={() => {
                setActiveNav("Settings");
                setSidebarOpen(false);
              }}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                activeNav === "Settings"
                  ? "bg-white font-semibold text-[#145337]"
                  : "text-emerald-50/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Settings size={18} strokeWidth={1.8} />
              Settings
            </Link>
          </div>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d7b75a] font-bold text-[#173d2b]">
              AD
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                School Admin
              </p>
              <p className="text-xs text-emerald-100/50">Administrator</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => console.log("Logout will be connected later.")}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-emerald-100/60 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-h-screen lg:pl-[270px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="flex h-20 items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              >
                <Menu size={21} />
              </button>

              <div>
                <p className="hidden text-xs text-slate-400 sm:block">
                  School Management
                </p>
                <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                  Dashboard
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative hidden w-56 xl:block">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  placeholder="Search..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-[#1b5e3f]"
                />
              </div>

              <button
                type="button"
                aria-label="View notifications"
                onClick={() =>
                  console.log("Notifications will be connected later.")
                }
                className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50"
              >
                <Bell size={20} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
              </button>

              <div className="hidden h-9 w-px bg-slate-200 sm:block" />

              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2f0e7] text-sm font-bold text-[#145337]">
                  AD
                </div>
                <div className="hidden xl:block">
                  <p className="text-sm font-semibold text-slate-800">
                    Admin
                  </p>
                  <p className="text-xs text-slate-400">Administrator</p>
                </div>
                <ChevronDown size={16} className="text-slate-400" />
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          {/* Welcome banner */}
          <section className="relative overflow-hidden rounded-3xl bg-[#145337] px-6 py-8 sm:px-9 sm:py-10">
            <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-40 right-24 h-72 w-72 rounded-full border border-white/10" />

            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-medium text-emerald-100/70">
                  Friday, September 19, 2026
                </p>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  Welcome back, Administrator!
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/70">
                  Here&apos;s what&apos;s happening at Deenway Islamic School
                  today. Manage your school operations from one place.
                </p>
              </div>

              <Link
                href="/admin-dashboard/students/new"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d7b75a] px-5 py-3 text-sm font-bold text-[#173d2b] transition hover:bg-[#e6ca79]"
              >
                <UserPlus size={18} />
                Enroll Student
              </Link>
            </div>
          </section>

          {/* Statistics */}
          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              const tone = toneClasses[stat.tone as keyof typeof toneClasses];

              return (
                <article
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone.icon}`}
                    >
                      <Icon size={23} strokeWidth={1.8} />
                    </div>
                    <button
                      type="button"
                      aria-label={`More options for ${stat.label}`}
                      onClick={() =>
                        console.log(`Options for ${stat.label}`)
                      }
                      className="text-slate-300 hover:text-slate-600"
                    >
                      <MoreHorizontal size={20} />
                    </button>
                  </div>

                  <p className="mt-5 text-sm font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </h3>

                  <div className="mt-4 flex items-center gap-2 text-xs">
                    <span className="flex items-center gap-1 font-bold text-emerald-600">
                      <ArrowUpRight size={14} />
                      {stat.change}
                    </span>
                    <span className="text-slate-400">{stat.description}</span>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Charts */}
          <section className="mt-7 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            {/* Enrollment chart */}
            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Enrollment Overview
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Student enrollment trends
                  </p>
                </div>

                <select
                  value={period}
                  onChange={(event) => setPeriod(event.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 outline-none focus:border-[#1b5e3f]"
                >
                  <option>This Year</option>
                  <option>Last Year</option>
                </select>
              </div>

              <div className="mt-7 flex items-end gap-3">
                <h4 className="text-3xl font-bold text-slate-900">1,248</h4>
                <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <ArrowUpRight size={14} />
                  12.5%
                </span>
              </div>

              <div className="mt-7 flex h-56 gap-3">
                <div className="flex flex-col justify-between pb-6 text-[10px] text-slate-400">
                  <span>100</span>
                  <span>75</span>
                  <span>50</span>
                  <span>25</span>
                  <span>0</span>
                </div>

                <div className="relative flex flex-1 items-end justify-between gap-1 border-b border-l border-slate-100 pb-0 pl-3">
                  <div className="pointer-events-none absolute inset-x-0 top-0 flex h-full flex-col justify-between pb-6">
                    {[1, 2, 3, 4].map((line) => (
                      <div
                        key={line}
                        className="border-t border-dashed border-slate-100"
                      />
                    ))}
                  </div>

                  {enrollmentData.map((item) => (
                    <div
                      key={item.month}
                      className="relative z-10 flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div
                        className="w-full max-w-[22px] rounded-t-md bg-[#76b991] transition hover:bg-[#145337]"
                        style={{ height: `${item.value}%` }}
                        title={`${item.month}: ${item.value}`}
                      />
                      <span className="text-[10px] text-slate-400">
                        {item.month}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#76b991]" />
                Enrollment activity
                <span className="ml-auto">{period}</span>
              </div>
            </article>

            {/* Class distribution */}
            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 sm:p-7">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Students by Class
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Current student distribution
                  </p>
                </div>
                <BookMarked size={21} className="text-[#1b5e3f]" />
              </div>

              <div className="mt-7 space-y-5">
                {classDistribution.map((item) => (
                  <div key={item.name}>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        {item.name}
                      </span>
                      <span className="font-bold text-slate-800">
                        {item.count} students
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#1b5e3f]"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Link
                href="/admin-dashboard/classes"
                className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-bold text-[#145337] transition hover:bg-[#e7f3ec]"
              >
                View all classes
                <ChevronRight size={15} />
              </Link>
            </article>
          </section>

          {/* Tables */}
          <section className="mt-7 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            {/* Recent students */}
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-7">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent Enrollments
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Latest students added to the school
                  </p>
                </div>
                <Link
                  href="/admin-dashboard/students"
                  className="flex items-center gap-1 text-xs font-bold text-[#145337] hover:underline"
                >
                  View all
                  <ArrowUpRight size={15} />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold sm:px-7">
                        Student
                      </th>
                      <th className="px-4 py-4 font-semibold">Class</th>
                      <th className="px-4 py-4 font-semibold">Date</th>
                      <th className="px-4 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((student) => (
                      <tr
                        key={student.id}
                        className="transition hover:bg-slate-50/50"
                      >
                        <td className="px-5 py-4 sm:px-7">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7f3ec] text-xs font-bold text-[#145337]">
                              {student.name
                                .split(" ")
                                .map((part) => part[0])
                                .join("")
                                .slice(0, 2)}
                            </div>
                            <div>
                              <p className="whitespace-nowrap text-sm font-semibold text-slate-700">
                                {student.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {student.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                          {student.className}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                          {student.date}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              student.status === "Active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {student.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredStudents.length === 0 && (
                  <p className="px-6 py-10 text-center text-sm text-slate-400">
                    No students found.
                  </p>
                )}
              </div>
            </article>

            {/* Recent payments */}
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent Payments
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Latest payment activity
                  </p>
                </div>
                <Link
                  href="/admin-dashboard/payments"
                  className="text-xs font-bold text-[#145337] hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {payments.map((payment) => (
                  <div
                    key={`${payment.name}-${payment.description}`}
                    className="flex items-center justify-between gap-3 p-5 sm:px-7"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7f3ec] text-xs font-bold text-[#145337]">
                        {payment.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-700">
                          {payment.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {payment.description}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-slate-700">
                        {payment.amount}
                      </p>
                      <p
                        className={`mt-1 text-[10px] font-bold ${
                          payment.status === "Paid"
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                      >
                        {payment.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <Wallet size={19} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">
                      Total collected this month
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      ₦8,420,000
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </section>

          {/* Quick actions */}
          <section className="mt-7">
            <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Enroll Student",
                  description: "Register a new student",
                  icon: UserPlus,
                  href: "/admin-dashboard/students/new",
                },
                {
                  title: "Manage Classes",
                  description: "View classes and subjects",
                  icon: BookOpen,
                  href: "/admin-dashboard/classes",
                },
                {
                  title: "Create Announcement",
                  description: "Share school updates",
                  icon: MessageSquare,
                  href: "/admin-dashboard/announcements/new",
                },
                {
                  title: "View Timetable",
                  description: "Manage academic schedules",
                  icon: CalendarDays,
                  href: "/admin-dashboard/timetable",
                },
              ].map((action) => {
                const Icon = action.icon;

                return (
                  <Link
                    key={action.title}
                    href={action.href}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#b7d4c1] hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e7f3ec] text-[#145337] transition group-hover:bg-[#145337] group-hover:text-white">
                      <Icon size={21} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-700">
                        {action.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {action.description}
                      </p>
                    </div>
                    <ArrowUpRight
                      size={17}
                      className="ml-auto shrink-0 text-slate-300 transition group-hover:text-[#145337]"
                    />
                  </Link>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}