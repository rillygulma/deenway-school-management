"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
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
  UserCheck,
  Users,
  Wallet,
  X,
  ArrowUpRight,
  CircleDollarSign,
  AlertCircle,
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
      { label: "Dashboard", icon: LayoutDashboard, href: "/guardian-dashboard" },
      { label: "My Children", icon: Users, href: "/guardian-dashboard/children" },
      { label: "Attendance", icon: UserCheck, href: "/guardian-dashboard/attendance" },
      { label: "Results", icon: FileText, href: "/guardian-dashboard/results" },
    ],
  },
  {
    title: "ACADEMICS",
    items: [
      { label: "Assignments", icon: ClipboardList, href: "/guardian-dashboard/assignments" },
      { label: "Timetable", icon: CalendarDays, href: "/guardian-dashboard/timetable" },
      { label: "Exams", icon: BookOpen, href: "/guardian-dashboard/exams" },
    ],
  },
  {
    title: "FINANCE & COMMUNICATION",
    items: [
      { label: "Payments & Invoices", icon: Wallet, href: "/guardian-dashboard/payments" },
      { label: "Announcements", icon: MessageSquare, href: "/guardian-dashboard/announcements" },
      { label: "Messages", icon: Bell, href: "/guardian-dashboard/messages", badge: "2" },
    ],
  },
];

const children = [
  { name: "Aisha Abdullahi", id: "DWS-2026-001", className: "Primary 4", attendance: "96%", average: "84%", fee: "Paid", initials: "AA" },
  { name: "Muhammad Ibrahim", id: "DWS-2026-002", className: "Primary 2", attendance: "92%", average: "78%", fee: "₦25,000 due", initials: "MI" },
];

const assignments = [
  { title: "Fractions and Decimals", child: "Aisha Abdullahi", subject: "Mathematics", due: "Oct 10, 2026", status: "Pending" },
  { title: "Reading Practice", child: "Muhammad Ibrahim", subject: "English", due: "Oct 09, 2026", status: "Submitted" },
  { title: "Human Body Systems", child: "Aisha Abdullahi", subject: "Basic Science", due: "Oct 12, 2026", status: "Pending" },
];

const payments = [
  { description: "Second Term Tuition", child: "Aisha Abdullahi", amount: "₦85,000", status: "Paid", date: "Oct 02, 2026" },
  { description: "Uniform Payment", child: "Muhammad Ibrahim", amount: "₦25,000", status: "Pending", date: "Due Oct 15, 2026" },
];

export default function GuardianDashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [selectedChild, setSelectedChild] = useState("All Children");
  const [search, setSearch] = useState("");

  const visibleAssignments = assignments.filter((item) => {
    const matchesChild = selectedChild === "All Children" || item.child === selectedChild;
    const matchesSearch = `${item.title} ${item.child} ${item.subject}`.toLowerCase().includes(search.toLowerCase());
    return matchesChild && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-800">
      {sidebarOpen && <button type="button" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#104b32] text-white transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white"><img src="/images/deenway-logo.jpg" alt="Deenway Islamic School logo" className="h-full w-full object-contain" /></div>
            <div className="leading-tight"><p className="text-sm font-bold tracking-wide">DEENWAY ISLAMIC</p><p className="mt-1 text-[10px] tracking-[0.2em] text-emerald-200">GUARDIAN PORTAL</p></div>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-lg p-1 text-emerald-100 hover:bg-white/10 lg:hidden"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-7">
          {navigationGroups.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-emerald-200/50">{group.title}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.label;
                  return <Link key={item.label} href={item.href} onClick={() => { setActiveNav(item.label); setSidebarOpen(false); }} className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm transition ${isActive ? "bg-white font-semibold text-[#145337] shadow-sm" : "text-emerald-50/70 hover:bg-white/10 hover:text-white"}`}><span className="flex items-center gap-3"><Icon size={18} strokeWidth={1.8} />{item.label}</span>{item.badge && <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isActive ? "bg-emerald-100 text-emerald-700" : "bg-[#d7b75a] text-[#173d2b]"}`}>{item.badge}</span>}</Link>;
                })}
              </div>
            </div>
          ))}
          <Link href="/guardian-dashboard/settings" onClick={() => { setActiveNav("Settings"); setSidebarOpen(false); }} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${activeNav === "Settings" ? "bg-white font-semibold text-[#145337]" : "text-emerald-50/70 hover:bg-white/10 hover:text-white"}`}><Settings size={18} strokeWidth={1.8} /> Settings</Link>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d7b75a] font-bold text-[#173d2b]">GA</div>
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-white">Guardian Account</p><p className="text-xs text-emerald-100/50">Parent / Guardian</p></div>
          </div>
          <button type="button" onClick={() => console.log("Connect logout here.")} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-emerald-100/60 hover:bg-white/10 hover:text-white"><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[270px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="flex h-20 items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-4">
              <button type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)} className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"><Menu size={21} /></button>
              <div><p className="hidden text-xs text-slate-400 sm:block">Parent & Guardian Portal</p><h1 className="text-lg font-bold text-slate-900 sm:text-xl">Dashboard</h1></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative hidden w-56 xl:block"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-[#1b5e3f]" /></div>
              <button type="button" className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"><Bell size={20} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" /></button>
              <div className="hidden h-9 w-px bg-slate-200 sm:block" />
              <div className="hidden items-center gap-2 sm:flex"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2f0e7] text-sm font-bold text-[#145337]">GA</div><div className="hidden xl:block"><p className="text-sm font-semibold text-slate-800">Guardian Account</p><p className="text-xs text-slate-400">Parent / Guardian</p></div><ChevronDown size={16} className="text-slate-400" /></div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <section className="relative overflow-hidden rounded-3xl bg-[#145337] px-6 py-8 sm:px-9 sm:py-10">
            <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-40 right-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div><p className="text-sm font-medium text-emerald-100/70">Thursday, October 8, 2026</p><h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Welcome back, Guardian!</h2><p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/70">Stay connected with your children's learning, attendance, assignments, results and school payments.</p></div>
              <Link href="/guardian-dashboard/payments" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d7b75a] px-5 py-3 text-sm font-bold text-[#173d2b] hover:bg-[#e6ca79]"><Wallet size={18} /> View Payments</Link>
            </div>
          </section>

          <section className="mt-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Viewing</p><h3 className="mt-1 text-lg font-bold text-slate-900">Children&apos;s Academic Activity</h3></div>
              <select value={selectedChild} onChange={(e) => setSelectedChild(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 outline-none focus:border-[#1b5e3f]"><option>All Children</option>{children.map((child) => <option key={child.id}>{child.name}</option>)}</select>
            </div>
          </section>

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Children", value: String(children.length), description: "Linked to your account", icon: Users, tone: "green" },
              { label: "Average Performance", value: "81%", description: "Across linked children", icon: GraduationCap, tone: "blue" },
              { label: "Attendance", value: "94%", description: "Combined attendance", icon: UserCheck, tone: "purple" },
              { label: "Outstanding Fees", value: "₦25,000", description: "Current balance", icon: CircleDollarSign, tone: "orange" },
            ].map((stat) => {
              const Icon = stat.icon;
              const tones = { green: "bg-emerald-50 text-emerald-700", blue: "bg-blue-50 text-blue-700", purple: "bg-violet-50 text-violet-700", orange: "bg-orange-50 text-orange-700" };
              return <article key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tones[stat.tone as keyof typeof tones]}`}><Icon size={23} /></div><MoreHorizontal size={20} className="text-slate-300" /></div><p className="mt-5 text-sm font-medium text-slate-500">{stat.label}</p><h3 className="mt-2 text-3xl font-bold text-slate-900">{stat.value}</h3><p className="mt-3 text-xs text-slate-400">{stat.description}</p></article>;
            })}
          </section>

          <section className="mt-7 grid gap-6 xl:grid-cols-2">
            {children.map((child) => (
              <article key={child.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e7f3ec] font-bold text-[#145337]">{child.initials}</div><div><h3 className="text-lg font-bold text-slate-900">{child.name}</h3><p className="mt-1 text-xs text-slate-400">{child.id} · {child.className}</p></div></div>
                  <Link href={`/guardian-dashboard/children/${child.id}`} className="text-xs font-bold text-[#145337] hover:underline">View profile</Link>
                </div>
                <div className="mt-7 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] uppercase tracking-wider text-slate-400">Attendance</p><p className="mt-2 text-xl font-bold text-slate-900">{child.attendance}</p></div>
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] uppercase tracking-wider text-slate-400">Average</p><p className="mt-2 text-xl font-bold text-slate-900">{child.average}</p></div>
                  <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] uppercase tracking-wider text-slate-400">Fees</p><p className={`mt-2 text-sm font-bold ${child.fee === "Paid" ? "text-emerald-600" : "text-amber-600"}`}>{child.fee}</p></div>
                </div>
              </article>
            ))}
          </section>

          <section className="mt-7 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7"><div><h3 className="text-lg font-bold text-slate-900">Recent Assignments</h3><p className="mt-1 text-sm text-slate-400">Work assigned to your children</p></div><Link href="/guardian-dashboard/assignments" className="flex items-center gap-1 text-xs font-bold text-[#145337]">View all <ArrowUpRight size={15} /></Link></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-4 sm:px-7">Assignment</th><th className="px-4 py-4">Child</th><th className="px-4 py-4">Due</th><th className="px-4 py-4">Status</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">{visibleAssignments.map((item) => <tr key={`${item.title}-${item.child}`} className="hover:bg-slate-50/50"><td className="px-5 py-4 sm:px-7"><p className="font-semibold text-slate-700">{item.title}</p><p className="mt-1 text-xs text-slate-400">{item.subject}</p></td><td className="px-4 py-4 text-xs text-slate-500">{item.child}</td><td className="px-4 py-4 text-xs text-slate-500">{item.due}</td><td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${item.status === "Submitted" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{item.status}</span></td></tr>)}</tbody>
                </table>
                {visibleAssignments.length === 0 && <p className="px-6 py-10 text-center text-sm text-slate-400">No assignments found.</p>}
              </div>
            </article>

            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7"><div><h3 className="text-lg font-bold text-slate-900">Payments</h3><p className="mt-1 text-sm text-slate-400">Recent fee activity</p></div><Link href="/guardian-dashboard/payments" className="text-xs font-bold text-[#145337]">View all</Link></div>
              <div className="divide-y divide-slate-100">{payments.map((payment) => <div key={`${payment.child}-${payment.description}`} className="p-5 sm:px-7"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-700">{payment.description}</p><p className="mt-1 text-xs text-slate-400">{payment.child} · {payment.date}</p></div><div className="text-right"><p className="text-sm font-bold text-slate-700">{payment.amount}</p><p className={`mt-1 text-[10px] font-bold ${payment.status === "Paid" ? "text-emerald-600" : "text-amber-600"}`}>{payment.status}</p></div></div></div>)}</div>
              <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:px-7"><div className="flex items-center gap-3"><div className="rounded-xl bg-amber-50 p-2.5 text-amber-700"><AlertCircle size={19} /></div><div><p className="text-xs text-slate-400">Outstanding balance</p><p className="mt-1 text-xl font-bold text-slate-900">₦25,000</p></div></div></div>
            </article>
          </section>

          <section className="mt-7">
            <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Check Results", description: "View your children's results", icon: FileText, href: "/guardian-dashboard/results" },
                { title: "Assignments", description: "Track school assignments", icon: ClipboardList, href: "/guardian-dashboard/assignments" },
                { title: "Attendance", description: "Review attendance records", icon: UserCheck, href: "/guardian-dashboard/attendance" },
                { title: "Make Payment", description: "Pay outstanding school fees", icon: Wallet, href: "/guardian-dashboard/payments" },
              ].map((action) => { const Icon = action.icon; return <Link key={action.title} href={action.href} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm hover:-translate-y-0.5 hover:border-[#b7d4c1] hover:shadow-md"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e7f3ec] text-[#145337] group-hover:bg-[#145337] group-hover:text-white"><Icon size={21} /></div><div className="min-w-0"><p className="text-sm font-bold text-slate-700">{action.title}</p><p className="mt-1 text-xs text-slate-400">{action.description}</p></div><ArrowUpRight size={17} className="ml-auto shrink-0 text-slate-300 group-hover:text-[#145337]" /></Link>; })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
