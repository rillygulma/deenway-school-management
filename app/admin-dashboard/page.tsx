"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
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
  UserCheck,
  Users,
  Wallet,
  X,
  ArrowUpRight,
  UserPlus,
  BookMarked,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import Image from "next/image";

type AnyRecord = Record<string, unknown>;

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  href: string;
  badge?: string;
};

type Student = {
  _id?: string;
  id?: string;
  admissionNo?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  fullName?: string;
  name?: string;
  className?: string;
  classId?: {
    name?: string;
    section?: string;
  };
  status?: string;
  createdAt?: string;
  enrollmentDate?: string;
  guardian?: {
    fullName?: string;
    name?: string;
    phone?: string;
  };
  guardianName?: string;
  guardianPhone?: string;
};

type Payment = {
  _id?: string;
  id?: string;
  amount?: number | string;
  amountPaid?: number | string;
  totalAmount?: number | string;
  status?: string;
  paymentStatus?: string;
  purpose?: string;
  description?: string;
  paymentFor?: string;
  createdAt?: string;
  paidAt?: string;
  student?: Student | string;
  studentName?: string;
};

type DashboardState = {
  students: Student[];
  teachers: AnyRecord[];
  guardians: AnyRecord[];
  payments: Payment[];
  loading: boolean;
  error: string;
};

const navigationGroups: {
  title: string;
  items: NavItem[];
}[] = [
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
        label: "Guardian Directory",
        icon: Users,
        href: "/admin-dashboard/guardians",
      },
    ],
  },
  {
    title: "ACADEMICS",
    items: [
      {
        label: "Manage Classes",
        icon: BookOpen,
        href: "/admin-dashboard/classes",
      },
      {
        label: "Manage Subjects",
        icon: BookOpen,
        href: "/admin-dashboard/academics/subjects",
      },
      {
        label: "Manage Class Timetable",
        icon: CalendarDays,
        href: "/admin-dashboard/academics/subjects/timetables",
      },
      {
        label: "Manage Exam Timetable",
        icon: ClipboardList,
        href: "/admin-dashboard/academics/examinations",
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
        href: "account-officer-dashboard/payments",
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
      },
    ],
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

function recordsFrom(payload: unknown): AnyRecord[] {
  if (Array.isArray(payload)) {
    return payload as AnyRecord[];
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const obj = payload as AnyRecord;

  for (const key of [
    "students",
    "teachers",
    "guardians",
    "payments",
    "data",
    "results",
    "items",
    "records",
  ]) {
    if (Array.isArray(obj[key])) {
      return obj[key] as AnyRecord[];
    }
  }

  return [];
}

function fullStudentName(student: Student): string {
  const direct = student.fullName || student.name;

  return String(
    direct ||
      [
        student.firstName,
        student.middleName,
        student.lastName,
      ]
        .filter(Boolean)
        .join(" ") ||
      "Unnamed student"
  );
}

function money(value: unknown): string {
  const amount =
    typeof value === "number"
      ? value
      : Number(
          String(value ?? "").replace(/[₦,\s]/g, "")
        );

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function dateLabel(value?: string): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function dateValue(item: AnyRecord): string | undefined {
  const value =
    item.createdAt ||
    item.enrollmentDate ||
    item.admissionDate ||
    item.date ||
    item.paidAt;

  return typeof value === "string" ? value : undefined;
}

function studentClass(student: Student): string {
  return student.className || student.classId?.name || "Not assigned";
}

function getAmount(payment: Payment): number {
  const raw =
    payment.amountPaid ??
    payment.amount ??
    payment.totalAmount ??
    0;

  const amount =
    typeof raw === "number"
      ? raw
      : Number(String(raw).replace(/[₦,\s]/g, ""));

  return Number.isFinite(amount) ? amount : 0;
}

function getPaymentStatus(payment: Payment): string {
  return String(
    payment.status || payment.paymentStatus || "Pending"
  );
}

function isPaid(payment: Payment): boolean {
  return [
    "paid",
    "successful",
    "completed",
    "approved",
  ].includes(getPaymentStatus(payment).toLowerCase());
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [period, setPeriod] = useState("This Year");
  const [search, setSearch] = useState("");

  const [dashboard, setDashboard] = useState<DashboardState>({
    students: [],
    teachers: [],
    guardians: [],
    payments: [],
    loading: true,
    error: "",
  });

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });

      const data = (await response
        .json()
        .catch(() => ({}))) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !data.success) {
        toast.error(data.message || "Unable to log out.");
        setLoggingOut(false);
        return;
      }

      toast.success("Logged out successfully.");

      setSidebarOpen(false);

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("LOGOUT ERROR:", error);

      toast.error("Unable to log out. Please try again.");

      setLoggingOut(false);
    }
  };

  // --------------------------------------------------
  // LOAD DASHBOARD DATA
  // --------------------------------------------------

  const loadDashboard = useCallback(async () => {
    const endpoints = [
      {
        key: "students",
        url: "/api/students?limit=1000",
      },
      {
        key: "teachers",
        url: "/api/teachers?limit=1000",
      },
      {
        key: "guardians",
        url: "/api/guardians?limit=1000",
      },
      {
        key: "payments",
        url: "/api/account-officer/payments?limit=10",
      },
    ] as const;

    try {
      const results = await Promise.all(
        endpoints.map(async (endpoint) => {
          try {
            const response = await fetch(endpoint.url, {
              cache: "no-store",
              credentials: "include",
            });

            if (!response.ok) {
              throw new Error(
                `${endpoint.url} returned ${response.status}`
              );
            }

            const payload: unknown = await response.json();

            return {
              key: endpoint.key,
              data: recordsFrom(payload),
              failed: false,
            };
          } catch (error) {
            console.error(
              `DASHBOARD API ERROR (${endpoint.url}):`,
              error
            );

            return {
              key: endpoint.key,
              data: [],
              failed: true,
            };
          }
        })
      );

      const resultMap = Object.fromEntries(
        results.map((result) => [result.key, result])
      );

      const students = (
        resultMap.students?.data ?? []
      ) as Student[];

      const teachers = (
        resultMap.teachers?.data ?? []
      ) as AnyRecord[];

      const guardianEndpoint =
        resultMap.guardians?.data ?? [];

      const payments = (
        resultMap.payments?.data ?? []
      ) as Payment[];

      // Derive distinct guardians from student records
      // when the dedicated guardian endpoint is unavailable
      // or returns no records.

      const guardianKeys = new Map<string, AnyRecord>();

      for (const student of students) {
        const guardian = student.guardian;

        const name = String(
          guardian?.fullName ||
            guardian?.name ||
            student.guardianName ||
            ""
        ).trim();

        const phone = String(
          guardian?.phone ||
            student.guardianPhone ||
            ""
        ).trim();

        if (!name && !phone) continue;

        guardianKeys.set(phone || name.toLowerCase(), {
          name: name || "Guardian",
          phone,
        });
      }

      const guardians = guardianEndpoint.length
        ? guardianEndpoint
        : Array.from(guardianKeys.values());

      const requiredFailed = resultMap.students?.failed;

      setDashboard({
        students,
        teachers,
        guardians,
        payments,
        loading: false,
        error: requiredFailed
          ? "Could not load students. Please check that /api/students is available."
          : "",
      });
    } catch (error) {
      console.error("DASHBOARD LOAD ERROR:", error);

      setDashboard((previous) => ({
        ...previous,
        loading: false,
        error: "Unable to load dashboard data. Please try again.",
      }));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard();
  }, [loadDashboard]);

  // --------------------------------------------------
  // STUDENTS
  // --------------------------------------------------

  const students = dashboard.students;

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students
      .filter((student) =>
        `${fullStudentName(student)} ${
          student.admissionNo ||
          student._id ||
          student.id ||
          ""
        } ${studentClass(student)}`
          .toLowerCase()
          .includes(query)
      )
      .sort(
        (a, b) =>
          new Date(dateValue(b as AnyRecord) || 0).getTime() -
          new Date(dateValue(a as AnyRecord) || 0).getTime()
      )
      .slice(0, 6);
  }, [students, search]);

  // --------------------------------------------------
  // DASHBOARD STATISTICS
  // --------------------------------------------------

  const stats = useMemo(() => {
    const paid = dashboard.payments
      .filter(isPaid)
      .reduce(
        (sum, payment) => sum + getAmount(payment),
        0
      );

    return [
      {
        label: "Total Students",
        value: students.length.toLocaleString("en-NG"),
        description: "Current records",
        icon: GraduationCap,
        tone: "green" as const,
      },
      {
        label: "Teaching Staff",
        value: dashboard.teachers.length.toLocaleString("en-NG"),
        description: "Current records",
        icon: UserCheck,
        tone: "blue" as const,
      },
      {
        label: "Total Guardians",
        value: dashboard.guardians.length.toLocaleString("en-NG"),
        description: "Unique guardian records",
        icon: Users,
        tone: "purple" as const,
      },
      {
        label: "Recorded Payments",
        value: money(paid),
        description: "From loaded payment records",
        icon: CircleDollarSign,
        tone: "orange" as const,
      },
    ];
  }, [
    students.length,
    dashboard.teachers.length,
    dashboard.guardians.length,
    dashboard.payments,
  ]);

  // --------------------------------------------------
  // ENROLLMENT CHART
  // --------------------------------------------------

  const enrollmentData = useMemo(() => {
    const now = new Date();

    const year =
      now.getFullYear() - (period === "Last Year" ? 1 : 0);

    const months = Array.from(
      { length: 12 },
      (_, month) => ({
        month: new Date(year, month, 1).toLocaleDateString(
          "en",
          { month: "short" }
        ),
        value: 0,
      })
    );

    for (const student of students) {
      const rawDate = dateValue(student as AnyRecord);

      if (!rawDate) continue;

      const date = new Date(rawDate);

      if (
        !Number.isNaN(date.getTime()) &&
        date.getFullYear() === year
      ) {
        months[date.getMonth()].value += 1;
      }
    }

    const max = Math.max(
      1,
      ...months.map((item) => item.value)
    );

    return months.map((item) => ({
      ...item,
      height: Math.max(
        item.value ? 8 : 2,
        (item.value / max) * 100
      ),
    }));
  }, [students, period]);

  // --------------------------------------------------
  // CLASS DISTRIBUTION
  // --------------------------------------------------

  const classDistribution = useMemo(() => {
    const counts = new Map<string, number>();

    for (const student of students) {
      const name = studentClass(student);

      counts.set(name, (counts.get(name) || 0) + 1);
    }

    const rows = Array.from(
      counts,
      ([name, count]) => ({ name, count })
    )
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const max = Math.max(
      1,
      ...rows.map((item) => item.count)
    );

    return rows.map((item) => ({
      ...item,
      percentage: (item.count / max) * 100,
    }));
  }, [students]);

  // --------------------------------------------------
  // RECENT PAYMENTS
  // --------------------------------------------------

  const recentPayments = useMemo(
    () => dashboard.payments.slice(0, 5),
    [dashboard.payments]
  );

  const collectedThisMonth = useMemo(() => {
    const now = new Date();

    return dashboard.payments
      .filter((payment) => {
        const rawDate = dateValue(payment as AnyRecord);

        if (!rawDate || !isPaid(payment)) {
          return false;
        }

        const date = new Date(rawDate);

        return (
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      })
      .reduce(
        (sum, payment) => sum + getAmount(payment),
        0
      );
  }, [dashboard.payments]);

  const today = new Date().toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40"
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-[#104b32] text-white shadow-2xl transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-24 shrink-0 items-center justify-between border-b border-white/10 px-5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white">
              <Image
  src="/images/deenway-logo.jpg"
  alt="Deenway Islamic School logo"
  width={200}
  height={200}
  priority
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
            className="rounded-lg p-2 text-emerald-100 transition hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
          {navigationGroups.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-emerald-200/50">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm transition ${
                        item.label === "Dashboard"
                          ? "bg-white font-semibold text-[#145337] shadow-sm"
                          : "text-emerald-50/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon size={18} strokeWidth={1.8} />
                        {item.label}
                      </span>

                      {item.badge && (
                        <span className="rounded-full bg-[#d7b75a] px-2 py-0.5 text-[10px] font-bold text-[#173d2b]">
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
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-emerald-50/70 transition hover:bg-white/10 hover:text-white"
            >
              <Settings size={18} strokeWidth={1.8} />
              Settings
            </Link>
          </div>
        </div>

        {/* ADMIN PROFILE AND LOGOUT */}

        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d7b75a] font-bold text-[#173d2b]">
              AD
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                School Admin
              </p>
              <p className="text-xs text-emerald-100/50">
                Administrator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-emerald-100/70 transition hover:bg-red-500/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loggingOut ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
                Signing out...
              </>
            ) : (
              <>
                <LogOut size={18} />
                Sign out
              </>
            )}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <div className="min-h-screen w-full">
        {/* HEADER */}

        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-20 max-w-[1600px] items-center justify-between gap-3 px-4 sm:gap-4 sm:px-8 lg:px-10">
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 hover:text-[#145337]"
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

            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="relative hidden w-44 lg:block xl:w-56">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  placeholder="Search students..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-[#1b5e3f]"
                />
              </div>

              <button
                type="button"
                aria-label="Refresh dashboard data"
                onClick={() => {
                  setDashboard((previous) => ({
                    ...previous,
                    loading: true,
                    error: "",
                  }));
                  void loadDashboard();
                }}
                disabled={dashboard.loading}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={19}
                  className={
                    dashboard.loading ? "animate-spin" : ""
                  }
                />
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
                  <p className="text-xs text-slate-400">
                    Administrator
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* DASHBOARD BODY */}

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-8 sm:py-7 lg:px-10 lg:py-9">
          {/* WELCOME SECTION */}

          <section className="relative overflow-hidden rounded-2xl bg-[#145337] px-5 py-7 sm:rounded-3xl sm:px-8 sm:py-9 lg:px-9">
            <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-40 right-24 h-72 w-72 rounded-full border border-white/10" />

            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-medium text-emerald-100/70">
                  {today}
                </p>

                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  Welcome back, Administrator!
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/70">
                  Here&apos;s what&apos;s happening at Deenway
                  Islamic School today. Manage your school
                  operations from one place.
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

          {/* ERROR MESSAGE */}

          {dashboard.error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />

              <div>
                {dashboard.error}
                <p className="mt-1 text-xs">
                  Other sections show the data returned by
                  their respective APIs.
                </p>
              </div>
            </div>
          )}

          {/* STATISTICS */}

          <section className="mt-6 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              const tone = toneClasses[stat.tone];

              return (
                <article
                  key={stat.label}
                  className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone.icon}`}
                    >
                      <Icon size={23} strokeWidth={1.8} />
                    </div>

                    <MoreHorizontal
                      size={20}
                      className="text-slate-300"
                    />
                  </div>

                  <p className="mt-5 text-sm font-medium text-slate-500">
                    {stat.label}
                  </p>

                  <h3
                    className={`mt-2 text-3xl font-bold tracking-tight ${tone.value}`}
                  >
                    {dashboard.loading ? (
                      <LoaderCircle
                        className="animate-spin"
                        size={25}
                      />
                    ) : (
                      stat.value
                    )}
                  </h3>

                  <p className="mt-4 text-xs text-slate-400">
                    {stat.description}
                  </p>
                </article>
              );
            })}
          </section>

          {/* ENROLLMENT AND CLASS DISTRIBUTION */}

          <section className="mt-6 grid grid-cols-1 items-stretch gap-5 2xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
            {/* ENROLLMENT OVERVIEW */}

            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Enrollment Overview
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    New student records by month
                  </p>
                </div>

                <select
                  value={period}
                  onChange={(event) =>
                    setPeriod(event.target.value)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 outline-none focus:border-[#1b5e3f]"
                >
                  <option>This Year</option>
                  <option>Last Year</option>
                </select>
              </div>

              <div className="mt-7 flex items-end gap-3">
                <h4 className="text-3xl font-bold text-slate-900">
                  {enrollmentData
                    .reduce(
                      (sum, item) => sum + item.value,
                      0
                    )
                    .toLocaleString("en-NG")}
                </h4>

                <span className="mb-1 text-xs text-slate-400">
                  enrollments in{" "}
                  {period === "This Year"
                    ? new Date().getFullYear()
                    : new Date().getFullYear() - 1}
                </span>
              </div>

              <div className="mt-7 flex h-56 min-w-0 gap-3">
                <div className="flex flex-col justify-between pb-6 text-[10px] text-slate-400">
                  <span>
                    {Math.max(
                      1,
                      ...enrollmentData.map(
                        (item) => item.value
                      )
                    )}
                  </span>
                  <span>75%</span>
                  <span>50%</span>
                  <span>25%</span>
                  <span>0</span>
                </div>

                <div className="relative flex min-w-0 flex-1 items-end justify-between gap-1 border-b border-l border-slate-100 pb-0 pl-3">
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
                      className="relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div
                        className="w-full max-w-8 rounded-t-md bg-[#76b991] transition-colors hover:bg-[#145337]"
                        style={{
                          height: `${item.height}%`,
                        }}
                        title={`${item.month}: ${item.value} enrollments`}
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

            {/* CLASS DISTRIBUTION */}

            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 sm:p-7">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Students by Class
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Distribution from student records
                  </p>
                </div>

                <BookMarked
                  size={21}
                  className="text-[#1b5e3f]"
                />
              </div>

              {dashboard.loading ? (
                <div className="flex justify-center py-10">
                  <LoaderCircle className="animate-spin text-emerald-700" />
                </div>
              ) : classDistribution.length ? (
                <div className="mt-7 space-y-5">
                  {classDistribution.map((item) => (
                    <div key={item.name}>
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                        <span className="truncate font-medium text-slate-600">
                          {item.name}
                        </span>

                        <span className="shrink-0 font-bold text-slate-800">
                          {item.count} students
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#1b5e3f]"
                          style={{
                            width: `${item.percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-slate-400">
                  No class data available yet.
                </p>
              )}

              <Link
                href="/admin-dashboard/classes"
                className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-bold text-[#145337] transition hover:bg-[#e7f3ec]"
              >
                View all classes
                <ChevronRight size={15} />
              </Link>
            </article>
          </section>

          {/* RECENT ENROLLMENTS AND PAYMENTS */}

          <section className="mt-6 grid grid-cols-1 items-stretch gap-5 2xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,1fr)]">
            {/* RECENT ENROLLMENTS */}

            <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-7">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent Enrollments
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Latest students from the database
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
                <table className="w-full min-w-140 text-left text-sm">
                  <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold sm:px-7">
                        Student
                      </th>
                      <th className="px-4 py-4 font-semibold">
                        Class
                      </th>
                      <th className="px-4 py-4 font-semibold">
                        Date
                      </th>
                      <th className="px-4 py-4 font-semibold">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody className="flex-1 divide-y divide-slate-100">
                    {filteredStudents.map(
                      (student, index) => {
                        const name = fullStudentName(student);
                        const status = String(
                          student.status || "Active"
                        );

                        return (
                          <tr
                            key={String(
                              student._id ||
                                student.id ||
                                student.admissionNo ||
                                index
                            )}
                            className="transition hover:bg-slate-50/50"
                          >
                            <td className="px-5 py-4 sm:px-7">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7f3ec] text-xs font-bold text-[#145337]">
                                  {name
                                    .split(/\s+/)
                                    .map((part) => part[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>

                                <div>
                                  <p className="whitespace-nowrap text-sm font-semibold text-slate-700">
                                    {name}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-400">
                                    {student.admissionNo ||
                                      student._id ||
                                      student.id ||
                                      "No admission number"}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                              {studentClass(student)}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                              {dateLabel(
                                dateValue(student as AnyRecord)
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                  status.toLowerCase() === "active"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>

                {!dashboard.loading &&
                  filteredStudents.length === 0 && (
                    <p className="px-6 py-10 text-center text-sm text-slate-400">
                      {search
                        ? "No students match your search."
                        : "No student records found."}
                    </p>
                  )}

                {dashboard.loading && (
                  <p className="px-6 py-10 text-center text-sm text-slate-400">
                    Loading student records…
                  </p>
                )}
              </div>
            </article>

            {/* RECENT PAYMENTS */}

            <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent Payments
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Latest records returned by the payments API
                  </p>
                </div>

                <Link
                  href="/admin-dashboard/payments"
                  className="text-xs font-bold text-[#145337] hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="flex-1 divide-y divide-slate-100">
                {recentPayments.map((payment, index) => {
                  const student =
                    typeof payment.student === "object" &&
                    payment.student
                      ? payment.student
                      : undefined;

                  const name =
                    payment.studentName ||
                    (student
                      ? fullStudentName(student)
                      : typeof payment.student === "string"
                        ? payment.student
                        : "Student payment");

                  const description =
                    payment.purpose ||
                    payment.description ||
                    payment.paymentFor ||
                    "School payment";

                  const status = getPaymentStatus(payment);

                  return (
                    <div
                      key={String(
                        payment._id || payment.id || index
                      )}
                      className="flex items-center justify-between gap-3 p-5 sm:px-7"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7f3ec] text-xs font-bold text-[#145337]">
                          {String(name)
                            .split(/\s+/)
                            .map((part) => part[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-700">
                            {name}
                          </p>

                          <p className="mt-1 truncate text-xs text-slate-400">
                            {description} ·{" "}
                            {dateLabel(
                              dateValue(payment as AnyRecord)
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-slate-700">
                          {money(getAmount(payment))}
                        </p>

                        <p
                          className={`mt-1 text-[10px] font-bold ${
                            isPaid(payment)
                              ? "text-emerald-600"
                              : "text-amber-600"
                          }`}
                        >
                          {status}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {!dashboard.loading &&
                  recentPayments.length === 0 && (
                    <p className="px-6 py-10 text-center text-sm text-slate-400">
                      No payment records returned by the API.
                    </p>
                  )}

                {dashboard.loading && (
                  <p className="px-6 py-10 text-center text-sm text-slate-400">
                    Loading payment records…
                  </p>
                )}
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <Wallet size={19} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Recorded paid amount this month (loaded records)
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {money(collectedThisMonth)}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </section>

          {/* QUICK ACTIONS */}

          <section className="mt-7">
            <h3 className="text-lg font-bold text-slate-900">
              Quick Actions
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
