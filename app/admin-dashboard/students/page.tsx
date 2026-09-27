"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Eye,
  Filter,
  GraduationCap,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import Image from "next/image";

type StudentStatus = "Active" | "Pending" | "Inactive";

type ApiStudent = {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  fullName: string;
  admissionNo: string;
  academicSession: string;
  className: string;
  gender: "Male" | "Female";
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  status: StudentStatus;
  profileImage?: string;
  createdAt?: string;
};

type Student = {
  id: string;
  name: string;
  admissionNo: string;
  gender: "Male" | "Female";
  className: string;
  guardian: string;
  email: string;
  phone: string;
  status: StudentStatus;
  initials: string;
  profileImage?: string;
};

const classOptions = [
  "All Classes",
  "Creche 1",
  "Creche 2",
  "Nursery 1",
  "Nursery 2",
  "Nursery 3",
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
  "Primary 6",
  "JSS 1",
  "JSS 2",
  "JSS 3",
  "SS 1",
  "SS 2",
  "SS 3",
];

const statusOptions = ["All Statuses", "Active", "Pending", "Inactive"];

const statusStyles: Record<StudentStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700",
  Pending: "bg-amber-50 text-amber-700",
  Inactive: "bg-slate-100 text-slate-500",
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("All Classes");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/students", {
        method: "GET",
        cache: "no-store",
      });

      const result: {
        success?: boolean;
        message?: string;
        data?: ApiStudent[];
      } = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to fetch students.");
      }

      /*
       * IMPORTANT:
       * The API must return `id`, not only MongoDB `_id`.
       *
       * We validate the ID here before allowing the student into
       * the UI. This prevents links such as:
       *
       * /admin-dashboard/students/undefined
       */
      const mappedStudents = (result.data ?? [])
        .map((student): Student | null => {
          const id = student.id;

          if (!id || id === "undefined" || id === "null") {
            console.error(
              "Student returned from API without a valid id:",
              student,
            );

            return null;
          }

          const name =
            student.fullName ||
            [student.firstName, student.middleName, student.lastName]
              .filter(Boolean)
              .join(" ");

          const initials = name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? "")
            .join("");

          return {
            id,
            name,
            admissionNo: student.admissionNo,
            gender: student.gender,
            className: student.className,
            guardian: student.guardianName,
            email: student.guardianEmail ?? "",
            phone: student.guardianPhone,
            status: student.status,
            initials,
            profileImage: student.profileImage,
          };
        })
        .filter((student): student is Student => student !== null);

      setStudents(mappedStudents);
    } catch (fetchError: unknown) {
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to fetch students.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchStudents();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const filteredStudents = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();

    return students.filter((student) => {
      const matchesSearch =
        !searchTerm ||
        `${student.name} ${student.admissionNo} ${student.email}`
          .toLowerCase()
          .includes(searchTerm);

      const matchesClass =
        classFilter === "All Classes" || student.className === classFilter;

      const matchesStatus =
        statusFilter === "All Statuses" || student.status === statusFilter;

      return matchesSearch && matchesClass && matchesStatus;
    });
  }, [students, search, classFilter, statusFilter]);

  const activeCount = students.filter(
    (student) => student.status === "Active",
  ).length;

  const pendingCount = students.filter(
    (student) => student.status === "Pending",
  ).length;

  const handleDelete = async (student: Student) => {
    if (!student.id || student.id === "undefined") {
      toast.error("Student ID is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setOpenMenu(null);

      const response = await fetch(
        `/api/students/${encodeURIComponent(student.id)}`,
        {
          method: "DELETE",
        },
      );

      const result: {
        success?: boolean;
        message?: string;
      } = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete student.");
      }

      toast.success(result.message || "Student deleted successfully.");

      setStudents((current) =>
        current.filter((currentStudent) => currentStudent.id !== student.id),
      );

      if (selectedStudent?.id === student.id) {
        setSelectedStudent(null);
      }
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete student.";

      toast.error(message);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setClassFilter("All Classes");
    setStatusFilter("All Statuses");
  };

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex min-h-24 max-w-[1600px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/admin-dashboard"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-[#145337]"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={20} />
            </Link>

            <div className="min-w-0">
              <p className="hidden text-xs text-slate-400 sm:block">
                School Management / Administration
              </p>

              <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
                Student Management
              </h1>
            </div>
          </div>

          <Link
            href="/admin-dashboard/students/new"
            className="flex shrink-0 items-center gap-2 rounded-xl bg-[#145337] px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d3c27] sm:px-5"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Enroll Student</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs text-slate-400">
          <Link
            href="/admin-dashboard"
            className="transition hover:text-[#145337]"
          >
            Dashboard
          </Link>

          <span>/</span>

          <span className="font-medium text-slate-600">Students</span>
        </div>

        {/* Intro */}
        <section className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#1b5e3f]">
              Student Directory
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Manage your students
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              View, organize, and manage student enrollment records across
              Deenway Islamic School.
            </p>
          </div>
        </section>

        {/* Summary cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Total Students"
            value={students.length.toString()}
            icon={GraduationCap}
            iconClass="bg-emerald-50 text-emerald-700"
            description="Registered in the database"
          />

          <SummaryCard
            label="Active Students"
            value={activeCount.toString()}
            icon={Users}
            iconClass="bg-blue-50 text-blue-700"
            description="Currently active"
          />

          <SummaryCard
            label="Pending Enrollment"
            value={pendingCount.toString()}
            icon={UserRound}
            iconClass="bg-amber-50 text-amber-700"
            description="Awaiting approval"
          />
        </section>

        {/* Student table */}
        <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
          {/* Table heading */}
          <div className="border-b border-slate-100 p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  All Students
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  {filteredStudents.length} student
                  {filteredStudents.length === 1 ? "" : "s"} found
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  showFilters
                    ? "border-[#145337] bg-[#e7f3ec] text-[#145337]"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal size={17} />
                Filters

                <ChevronDown
                  size={15}
                  className={showFilters ? "rotate-180" : ""}
                />
              </button>
            </div>

            {/* Search */}
            <div className="mt-5 flex flex-col gap-3 lg:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, admission number, or email..."
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition focus:border-[#1b5e3f] focus:bg-white focus:ring-4 focus:ring-[#1b5e3f]/10"
                />
              </div>

              <div className="hidden gap-3 md:flex">
                <FilterSelect
                  value={classFilter}
                  options={classOptions}
                  onChange={setClassFilter}
                />

                <FilterSelect
                  value={statusFilter}
                  options={statusOptions}
                  onChange={setStatusFilter}
                />
              </div>
            </div>

            {/* Mobile filters */}
            {showFilters && (
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 md:hidden">
                <label className="text-xs font-semibold text-slate-500">
                  Class

                  <select
                    value={classFilter}
                    onChange={(event) => setClassFilter(event.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#145337]"
                  >
                    {classOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-500">
                  Status

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#145337]"
                  >
                    {statusOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {(search ||
              classFilter !== "All Classes" ||
              statusFilter !== "All Statuses") && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#145337] hover:underline"
              >
                <X size={14} />
                Clear all filters
              </button>
            )}
          </div>

          {/* Responsive table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-4 font-semibold sm:px-7">
                    Student
                  </th>

                  <th className="px-4 py-4 font-semibold">Class</th>

                  <th className="px-4 py-4 font-semibold">Guardian</th>

                  <th className="px-4 py-4 font-semibold">Gender</th>

                  <th className="px-4 py-4 font-semibold">Status</th>

                  <th className="px-4 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-16 text-center text-sm text-slate-400"
                    >
                      Loading students...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <p className="text-sm text-red-500">{error}</p>

                      <button
                        type="button"
                        onClick={() => void fetchStudents()}
                        className="mt-3 rounded-lg bg-[#145337] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Try again
                      </button>
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                          <GraduationCap size={25} />
                        </div>

                        <h4 className="mt-4 font-bold text-slate-700">
                          No students found
                        </h4>

                        <p className="mt-2 text-sm text-slate-400">
                          Try adjusting your search or filter options.
                        </p>

                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-4 text-sm font-semibold text-[#145337] hover:underline"
                        >
                          Clear filters
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, index) => (
                    <tr
                      key={
                        student.id ||
                        `student-${student.admissionNo || index}`
                      }
                      className="transition hover:bg-slate-50/60"
                    >
                      {/* Student */}
                      <td className="px-5 py-4 sm:px-7">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e7f3ec] text-xs font-bold text-[#145337]">
                            {student.profileImage ? (
                              <Image
                                src={student.profileImage}
                                alt={student.name}
                                width={44}
                                height={44}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              student.initials
                            )}
                          </div>

                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedStudent(student)}
                              className="text-left text-sm font-bold text-slate-700 hover:text-[#145337] hover:underline"
                            >
                              {student.name}
                            </button>

                            <p className="mt-1 text-xs text-slate-400">
                              {student.admissionNo}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Class */}
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {student.className}
                      </td>

                      {/* Guardian */}
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {student.guardian}
                      </td>

                      {/* Gender */}
                      <td className="px-4 py-4 text-sm text-slate-500">
                        {student.gender}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold ${statusStyles[student.status]}`}
                        >
                          {student.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="relative px-4 py-4 text-right">
                        <button
                          type="button"
                          aria-label={`Actions for ${student.name}`}
                          onClick={() =>
                            setOpenMenu(
                              openMenu === student.id ? null : student.id,
                            )
                          }
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        >
                          <MoreHorizontal size={19} />
                        </button>

                        {openMenu === student.id && (
                          <div className="absolute right-5 top-12 z-20 w-48 rounded-xl border border-slate-200 bg-white p-1 text-left shadow-xl">
                            {/* View profile */}
                            <Link
                              href={`/admin-dashboard/students/${encodeURIComponent(
                                student.id,
                              )}`}
                              onClick={() => setOpenMenu(null)}
                              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <Eye size={15} />
                              View profile
                            </Link>

                            {/* Edit student */}
                            <Link
                              href={`/admin-dashboard/students/${encodeURIComponent(
                                student.id,
                              )}`}
                              onClick={() => setOpenMenu(null)}
                              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <Pencil size={15} />
                              Edit student
                            </Link>

                            {/* Delete student */}
                            <button
                              type="button"
                              onClick={() => void handleDelete(student)}
                              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={15} />
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-7">
            <p>
              Showing {filteredStudents.length} of {students.length} students
            </p>

            <p className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live database
            </p>
          </div>
        </section>
      </div>

      {/* Student profile modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedStudent(null)}
          role="presentation"
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-profile-title"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-7">
              <h3
                id="student-profile-title"
                className="text-lg font-bold text-slate-900"
              >
                Student Profile
              </h3>

              <button
                type="button"
                aria-label="Close profile"
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#e7f3ec] text-lg font-bold text-[#145337]">
                  {selectedStudent.profileImage ? (
                    <Image
                      src={selectedStudent.profileImage}
                      alt={selectedStudent.name}
                      width={64}
                      height={64}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedStudent.initials
                  )}
                </div>

                <div>
                  <h4 className="text-xl font-bold text-slate-900">
                    {selectedStudent.name}
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    {selectedStudent.admissionNo}
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-[10px] font-bold ${statusStyles[selectedStudent.status]}`}
                  >
                    {selectedStudent.status}
                  </span>
                </div>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <ProfileField
                  label="Class"
                  value={selectedStudent.className}
                />

                <ProfileField
                  label="Gender"
                  value={selectedStudent.gender}
                />

                <ProfileField
                  label="Guardian"
                  value={selectedStudent.guardian}
                />

                <ProfileField
                  label="Phone"
                  value={selectedStudent.phone}
                />

                <div className="sm:col-span-2">
                  <ProfileField
                    label="Email"
                    value={selectedStudent.email}
                  />
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/admin-dashboard/students/${encodeURIComponent(
                    selectedStudent.id,
                  )}`}
                  onClick={() => setSelectedStudent(null)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#145337] px-4 py-3 text-sm font-bold text-white hover:bg-[#0d3c27]"
                >
                  View full profile
                  <ArrowUpRight size={16} />
                </Link>

                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  iconClass,
  description,
}: {
  label: string;
  value: string;
  icon: typeof GraduationCap;
  iconClass: string;
  description: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>

          <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={23} strokeWidth={1.8} />
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-400">{description}</p>
    </article>
  );
}

function FilterSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="relative">
      <Filter
        size={14}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 min-w-40 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-xs font-semibold text-slate-600 outline-none transition focus:border-[#145337]"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>

      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </label>
  );
}

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-[11px] font-medium text-slate-400">{label}</p>

      <p className="mt-1 wrap-break-word text-sm font-semibold text-slate-700">
        {value || "Not provided"}
      </p>
    </div>
  );
}