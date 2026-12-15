"use client";

import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Edit3,
  GraduationCap,
  Loader2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import toast from "react-hot-toast";

type ClassStatus = "Active" | "Inactive";

interface AcademicSession {
  id: string;
  _id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
  isCurrent: boolean;
}

interface SchoolClass {
  id: string;
  name: string;
  section: string;
  academicSession: string;
  classTeacher: string;
  capacity: number;
  studentCount: number;
  status: ClassStatus;
  createdAt: string;
  updatedAt: string;
}

interface ClassFormData {
  name: string;
  section: string;
  academicSession: string;
  classTeacher: string;
  capacity: string;
  status: ClassStatus;
}

interface ApiClass {
  id?: string;
  _id?: string;
  name?: string;
  section?: string;
  academicSession?: string;
  classTeacher?: string;
  capacity?: number;
  studentCount?: number;
  status?: ClassStatus;
  createdAt?: string;
  updatedAt?: string;
}

const emptyForm: ClassFormData = {
  name: "",
  section: "",
  academicSession: "",
  classTeacher: "",
  capacity: "40",
  status: "Active",
};

export default function ClassesPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [academicSessions, setAcademicSessions] =
    useState<AcademicSession[]>([]);
  const [sessionsLoading, setSessionsLoading] =
    useState(true);

  const [search, setSearch] = useState("");
  const [session, setSession] = useState("");

  const [statusFilter, setStatusFilter] = useState<
    "All" | ClassStatus
  >("All");

  const [showModal, setShowModal] = useState(false);

  const [editingClass, setEditingClass] =
    useState<SchoolClass | null>(null);

  const [form, setForm] =
    useState<ClassFormData>(emptyForm);

  /**
   * Fetch academic sessions from API.
   */
  const fetchAcademicSessions = useCallback(async () => {
    try {
      setSessionsLoading(true);

      const response = await fetch(
        "/api/academic-sessions",
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to load academic sessions",
        );
      }

      const rawSessions = Array.isArray(result.data)
        ? result.data
        : [];

      const normalizedSessions =
        rawSessions
          .map(
            (
              item: Partial<AcademicSession>,
            ): AcademicSession | null => {
              const id = item.id ?? item._id;

              if (!id || !item.name) {
                return null;
              }

              return {
                id: String(id),
                _id: String(item._id ?? id),
                name: item.name,
                startDate: item.startDate ?? "",
                endDate: item.endDate ?? "",
                status:
                  item.status === "Inactive"
                    ? "Inactive"
                    : "Active",
                isCurrent: Boolean(
                  item.isCurrent,
                ),
              };
            },
          )
          .filter(
            (
              item: AcademicSession | null,
            ): item is AcademicSession =>
              item !== null,
          );

      setAcademicSessions(normalizedSessions);

      const currentSession =
        normalizedSessions.find(
          (item: AcademicSession) =>
            item.isCurrent,
        ) ?? normalizedSessions[0];

      if (currentSession) {
        setSession(currentSession.name);

        setForm((current) => ({
          ...current,
          academicSession:
            current.academicSession ||
            currentSession.name,
        }));
      } else {
        setSession("");

        setForm((current) => ({
          ...current,
          academicSession: "",
        }));
      }
    } catch (error) {
      console.error(
        "Failed to load academic sessions:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load academic sessions",
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  /**
   * Load academic sessions when page opens.
   */
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchAcademicSessions();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [fetchAcademicSessions]);

  /**
   * Normalize MongoDB/API class objects.
   *
   * Supports both:
   * {
   *   id: "..."
   * }
   *
   * and:
   * {
   *   _id: "..."
   * }
   */
  const normalizeClass = useCallback(
    (item: ApiClass): SchoolClass | null => {
      const id = item.id ?? item._id;

      if (!id) {
        console.warn(
          "Class record has no id:",
          item,
        );

        return null;
      }

      return {
        id: String(id),
        name: item.name ?? "",
        section: item.section ?? "",
        academicSession:
          item.academicSession ?? "",
        classTeacher:
          item.classTeacher ?? "",
        capacity:
          typeof item.capacity === "number"
            ? item.capacity
            : 40,
        studentCount:
          typeof item.studentCount === "number"
            ? item.studentCount
            : 0,
        status:
          item.status === "Inactive"
            ? "Inactive"
            : "Active",
        createdAt:
          item.createdAt ?? "",
        updatedAt:
          item.updatedAt ?? "",
      };
    },
    [],
  );

  /**
   * Fetch classes.
   */
  const fetchClasses = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (session) {
        params.set(
          "academicSession",
          session,
        );
      }

      if (search.trim()) {
        params.set(
          "search",
          search.trim(),
        );
      }

      if (statusFilter !== "All") {
        params.set(
          "status",
          statusFilter,
        );
      }

      const queryString = params.toString();

      const response = await fetch(
        queryString
          ? `/api/classes?${queryString}`
          : "/api/classes",
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to load classes",
        );
      }

      const rawClasses = Array.isArray(
        result.data,
      )
        ? result.data
        : [];

      const normalizedClasses =
        rawClasses
          .map((item: ApiClass) =>
            normalizeClass(item),
          )
          .filter(
            (
              item: SchoolClass | null,
            ): item is SchoolClass =>
              item !== null,
          );

      setClasses(normalizedClasses);
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load classes",
      );
    } finally {
      setLoading(false);
    }
  }, [
    normalizeClass,
    search,
    session,
    statusFilter,
  ]);

  /**
   * Fetch classes whenever the
   * selected session/search/status changes.
   */
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void fetchClasses();
    }, 300);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [fetchClasses]);

  const stats = useMemo(() => {
    const active = classes.filter(
      (item) => item.status === "Active",
    ).length;

    const inactive = classes.filter(
      (item) => item.status === "Inactive",
    ).length;

    const totalCapacity = classes.reduce(
      (total, item) =>
        total + item.capacity,
      0,
    );

    const totalStudents = classes.reduce(
      (total, item) =>
        total + (item.studentCount || 0),
      0,
    );

    return {
      total: classes.length,
      active,
      inactive,
      capacity: totalCapacity,
      students: totalStudents,
    };
  }, [classes]);

  /**
   * Get the best default academic session.
   */
  const getDefaultSession = useCallback(() => {
    return (
      session ||
      academicSessions.find(
        (item) => item.isCurrent,
      )?.name ||
      academicSessions[0]?.name ||
      ""
    );
  }, [academicSessions, session]);

  /**
   * Open create modal.
   */
  const openCreateModal = () => {
    setEditingClass(null);

    setForm({
      ...emptyForm,
      academicSession:
        getDefaultSession(),
    });

    setShowModal(true);
  };

  /**
   * Open edit modal.
   */
  const openEditModal = (
    classItem: SchoolClass,
  ) => {
    setEditingClass(classItem);

    setForm({
      name: classItem.name,
      section: classItem.section,
      academicSession:
        classItem.academicSession,
      classTeacher:
        classItem.classTeacher,
      capacity: String(
        classItem.capacity,
      ),
      status: classItem.status,
    });

    setShowModal(true);
  };

  /**
   * Close modal.
   */
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingClass(null);

    setForm({
      ...emptyForm,
      academicSession:
        getDefaultSession(),
    });
  };

  /**
   * Update form.
   */
  const updateForm = <
    K extends keyof ClassFormData
  >(
    field: K,
    value: ClassFormData[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  /**
   * Create or update class.
   */
const handleSubmit = async (
  event: React.FormEvent<HTMLFormElement>,
) => {
  event.preventDefault();

  const name = form.name.trim();
  const section = form.section.trim();
  const academicSession =
    form.academicSession.trim();
  const classTeacher =
    form.classTeacher.trim();
  const capacity = Number(form.capacity);

  if (!name) {
    toast.error("Class name is required.");
    return;
  }

  if (!academicSession) {
    toast.error("Academic session is required.");
    return;
  }

  /**
   * Academic session must match:
   * 2026/2027
   */
  if (
    !/^\d{4}\/\d{4}$/.test(
      academicSession,
    )
  ) {
    toast.error(
      `Invalid academic session: "${academicSession}". Expected format: 2026/2027.`,
    );
    return;
  }

  if (
    !Number.isInteger(capacity) ||
    capacity < 1
  ) {
    toast.error(
      "Enter a valid class capacity.",
    );
    return;
  }

  if (capacity > 500) {
    toast.error(
      "Class capacity cannot exceed 500.",
    );
    return;
  }

  setSaving(true);

  try {
    const payload = {
      name,
      section,
      academicSession,
      classTeacher,
      capacity,
      status: form.status,
    };

    const url = editingClass
      ? `/api/classes/${editingClass.id}`
      : "/api/classes";

    const response = await fetch(url, {
      method: editingClass
        ? "PUT"
        : "POST",
      headers: {
        "Content-Type":
          "application/json",
      },
      body: JSON.stringify(payload),
    });

    /**
     * Read the response as text first.
     * This prevents JSON parsing errors from
     * hiding the real server response.
     */
    const responseText =
      await response.text();

    let result: {
      success?: boolean;
      message?: string;
      error?: string;
      errors?: Record<
        string,
        string[] | undefined
      >;
      data?: ApiClass;
    } = {};

    try {
      result = responseText
        ? (JSON.parse(
            responseText,
          ) as typeof result)
        : {};
    } catch {
      throw new Error(
        `The server returned an invalid response (HTTP ${response.status}).`,
      );
    }

    if (!response.ok) {
      const validationDetails =
        result.errors
          ? Object.entries(
              result.errors,
            )
              .filter(
                (
                  [, messages],
                ) =>
                  Array.isArray(
                    messages,
                  ) &&
                  messages.length > 0,
              )
              .map(
                ([field, messages]) =>
                  `${field}: ${messages?.join(", ")}`,
              )
              .join(" | ")
          : "";

      throw new Error(
        [
          result.message,
          result.error,
          validationDetails,
        ]
          .filter(
            (
              value,
            ): value is string =>
              typeof value ===
                "string" &&
              value.trim().length > 0,
          )
          .join(" — ") ||
          `Failed to save class (HTTP ${response.status}).`,
      );
    }

    toast.success(
      editingClass
        ? "Class updated successfully."
        : "Class created successfully.",
    );

    setShowModal(false);
    setEditingClass(null);

    setForm({
      ...emptyForm,
      academicSession:
        getDefaultSession(),
    });

    await fetchClasses();
  } catch (error) {
    console.error(
      "handleSubmit error:",
      error,
    );

    toast.error(
      error instanceof Error
        ? error.message
        : "Failed to save class.",
    );
  } finally {
    setSaving(false);
  }
};


  /**
   * Delete class.
   */
  const handleDelete = async (
    classItem: SchoolClass,
  ) => {
    const classLabel =
      classItem.section
        ? `${classItem.name} ${classItem.section}`
        : classItem.name;

    const confirmed =
      window.confirm(
        `Are you sure you want to delete ${classLabel}?`,
      );

    if (!confirmed) return;

    try {
      setDeletingId(classItem.id);

      const response = await fetch(
        `/api/classes/${classItem.id}`,
        {
          method: "DELETE",
        },
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to delete class",
        );
      }

      setClasses((current) =>
        current.filter(
          (item) =>
            item.id !== classItem.id,
        ),
      );

      toast.success(
        "Class deleted successfully",
      );
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete class",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const getClassLabel = (
    classItem: SchoolClass,
  ) => {
    return classItem.section
      ? `${classItem.name} ${classItem.section}`
      : classItem.name;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#1b5e3f]">
              <GraduationCap className="h-4 w-4" />
              Academic Management
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Classes
            </h1>

            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Create and manage school
              classes, sections, class
              teachers and student capacity.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            disabled={
              sessionsLoading ||
              academicSessions.length === 0
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#164d34] focus:outline-none focus:ring-2 focus:ring-[#1b5e3f]/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Create Class
          </button>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Classes"
            value={stats.total}
            icon={
              <BookOpen className="h-5 w-5" />
            }
          />

          <StatCard
            label="Active Classes"
            value={stats.active}
            icon={
              <CheckCircle2 className="h-5 w-5" />
            }
          />

          <StatCard
            label="Inactive Classes"
            value={stats.inactive}
            icon={
              <AlertCircle className="h-5 w-5" />
            }
          />

          <StatCard
            label="Total Students"
            value={stats.students}
            icon={
              <Users className="h-5 w-5" />
            }
          />
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px]">

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value,
                  )
                }
                placeholder="Search class or class teacher..."
                className={inputClass.replace(
                  "px-3.5",
                  "pl-10 pr-4",
                )}
              />
            </div>

            <div className="relative">
              <select
                value={session}
                onChange={(event) =>
                  setSession(
                    event.target.value,
                  )
                }
                disabled={
                  sessionsLoading ||
                  academicSessions.length === 0
                }
                className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10 disabled:cursor-not-allowed disabled:bg-slate-50"
              >
                {sessionsLoading ? (
                  <option value="">
                    Loading sessions...
                  </option>
                ) : academicSessions.length ===
                  0 ? (
                  <option value="">
                    No academic sessions found
                  </option>
                ) : (
                  academicSessions.map(
                    (item) => (
                      <option
                        key={item.id}
                        value={item.name}
                      >
                        {item.name}
                        {item.isCurrent
                          ? " (Current)"
                          : ""}
                      </option>
                    ),
                  )
                )}
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target
                      .value as
                      | "All"
                      | ClassStatus,
                  )
                }
                className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10"
              >
                <option value="All">
                  All Status
                </option>

                <option value="Active">
                  Active
                </option>

                <option value="Inactive">
                  Inactive
                </option>
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                Class Directory
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {loading
                  ? "Loading classes..."
                  : `${classes.length} class${
                      classes.length === 1
                        ? ""
                        : "es"
                    } found`}
              </p>
            </div>

            {loading && (
              <Loader2 className="h-5 w-5 animate-spin text-[#1b5e3f]" />
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Class
                  </th>

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Academic Session
                  </th>

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Class Teacher
                  </th>

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Students
                  </th>

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>

                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-14 text-center"
                    >
                      <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#1b5e3f]" />

                      <p className="mt-3 text-sm font-medium text-slate-700">
                        Loading classes...
                      </p>
                    </td>
                  </tr>
                ) : classes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-16 text-center"
                    >
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                        <BookOpen className="h-6 w-6 text-slate-400" />
                      </div>

                      <h3 className="mt-4 text-sm font-semibold text-slate-900">
                        No classes found
                      </h3>

                      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                        Create your first class
                        or change the current
                        filters.
                      </p>

                      <button
                        type="button"
                        onClick={
                          openCreateModal
                        }
                        disabled={
                          sessionsLoading ||
                          academicSessions.length ===
                            0
                        }
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1b5e3f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#164d34] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-4 w-4" />
                        Create Class
                      </button>
                    </td>
                  </tr>
                ) : (
                  classes.map((classItem) => {
                    const studentCount =
                      classItem.studentCount ||
                      0;

                    const capacity =
                      classItem.capacity || 1;

                    const percentage =
                      Math.min(
                        (studentCount /
                          capacity) *
                          100,
                        100,
                      );

                    const isFull =
                      studentCount >=
                      capacity;

                    return (
                      <tr
                        key={classItem.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        {/* Class */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
                              <GraduationCap className="h-5 w-5" />
                            </div>

                            <div>
                              <p className="font-semibold text-slate-900">
                                {getClassLabel(
                                  classItem,
                                )}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                {classItem.section
                                  ? `Section ${classItem.section}`
                                  : "No section"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Academic Session */}
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {
                            classItem.academicSession
                          }
                        </td>

                        {/* Class Teacher */}
                        <td className="px-5 py-4">
                          {classItem.classTeacher ? (
                            <span className="text-sm font-medium text-slate-700">
                              {
                                classItem.classTeacher
                              }
                            </span>
                          ) : (
                            <span className="text-sm text-slate-400">
                              Not assigned
                            </span>
                          )}
                        </td>

                        {/* Students */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-slate-400" />

                            <span
                              className={`text-sm font-semibold ${
                                isFull
                                  ? "text-red-600"
                                  : "text-slate-700"
                              }`}
                            >
                              {studentCount} /{" "}
                              {capacity}
                            </span>
                          </div>

                          <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                isFull
                                  ? "bg-red-500"
                                  : "bg-[#1b5e3f]"
                              }`}
                              style={{
                                width: `${percentage}%`,
                              }}
                            />
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <StatusBadge
                            status={
                              classItem.status
                            }
                          />
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">

                            {/* Assign Students */}
                            <Link
                              href={`/admin-dashboard/classes/${classItem.id}/assign`}
                              title="Assign students"
                              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1b5e3f]/20 bg-[#1b5e3f]/5 px-3 text-xs font-semibold text-[#1b5e3f] transition hover:bg-[#1b5e3f]/10"
                            >
                              <UserPlus className="h-4 w-4" />

                              <span className="hidden xl:inline">
                                Assign
                              </span>
                            </Link>

                            {/* Timetable */}
                            <Link
                              href={`/admin-dashboard/classes/${classItem.id}/timetable`}
                              title="View timetable"
                              className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                            >
                              <CalendarDays className="h-4 w-4" />

                              <span className="hidden xl:inline">
                                Timetable
                              </span>
                            </Link>

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal(
                                  classItem,
                                )
                              }
                              title="Edit class"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#1b5e3f]/30 hover:bg-[#1b5e3f]/5 hover:text-[#1b5e3f]"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(
                                  classItem,
                                )
                              }
                              disabled={
                                deletingId ===
                                classItem.id
                              }
                              title="Delete class"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId ===
                              classItem.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>

                            {/* More */}
                            <button
                              type="button"
                              title="More options"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingClass
                    ? "Edit Class"
                    : "Create Class"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {editingClass
                    ? "Update the class information below."
                    : "Add a new class to the school."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div className="space-y-5 p-5">

                <div className="grid gap-5 sm:grid-cols-2">

                  <FormField
                    label="Class Name"
                    required
                  >
                    <input
                      type="text"
                      value={form.name}
                      onChange={(event) =>
                        updateForm(
                          "name",
                          event.target.value,
                        )
                      }
                      placeholder="e.g. JSS 1"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Section">
                    <input
                      type="text"
                      value={form.section}
                      onChange={(event) =>
                        updateForm(
                          "section",
                          event.target.value,
                        )
                      }
                      placeholder="e.g. A"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField
                    label="Academic Session"
                    required
                  >
                    <select
                      value={
                        form.academicSession
                      }
                      onChange={(event) =>
                        updateForm(
                          "academicSession",
                          event.target.value,
                        )
                      }
                      disabled={
                        sessionsLoading ||
                        academicSessions.length ===
                          0
                      }
                      className={inputClass}
                    >
                      {sessionsLoading ? (
                        <option value="">
                          Loading sessions...
                        </option>
                      ) : academicSessions.length ===
                        0 ? (
                        <option value="">
                          No academic sessions available
                        </option>
                      ) : (
                        academicSessions.map(
                          (item) => (
                            <option
                              key={item.id}
                              value={item.name}
                            >
                              {item.name}
                              {item.isCurrent
                                ? " (Current)"
                                : ""}
                            </option>
                          ),
                        )
                      )}
                    </select>
                  </FormField>

                  <FormField
                    label="Class Capacity"
                    required
                  >
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={form.capacity}
                      onChange={(event) =>
                        updateForm(
                          "capacity",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />
                  </FormField>
                </div>

                <FormField label="Class Teacher">
                  <input
                    type="text"
                    value={form.classTeacher}
                    onChange={(event) =>
                      updateForm(
                        "classTeacher",
                        event.target.value,
                      )
                    }
                    placeholder="Enter class teacher name"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Status">
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm(
                        "status",
                        event.target
                          .value as ClassStatus,
                      )
                    }
                    className={inputClass}
                  >
                    <option value="Active">
                      Active
                    </option>

                    <option value="Inactive">
                      Inactive
                    </option>
                  </select>
                </FormField>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    sessionsLoading ||
                    academicSessions.length ===
                      0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#164d34] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}

                  {editingClass
                    ? "Update Class"
                    : "Create Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
          {icon}
        </div>

        <span className="text-2xl font-bold text-slate-900">
          {value}
        </span>
      </div>

      <p className="mt-4 text-sm font-medium text-slate-500">
        {label}
      </p>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: ClassStatus;
}) {
  const active = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-slate-400"
        }`}
      />

      {status}
    </span>
  );
}

function FormField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      {children}
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10";
