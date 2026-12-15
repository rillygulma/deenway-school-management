"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CheckCircle2,
  Edit3,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

type Option = {
  id: string;
  name: string;
};

type StudentOption = Option & {
  admissionNo?: string;
};

type ClassOption = Option & {
  academicSession: string;
  capacity?: number;
  status?: string;
  section?: string;
};

type SessionOption = Option;

type PopulatedStudent = {
  _id: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  fullName?: string;
  admissionNo?: string;
  profileImage?: string;
  gender?: string;
  status?: string;
} | null;

type PopulatedClass = {
  _id: string;
  name?: string;
  section?: string;
  academicSession?: string;
  capacity?: number;
  status?: string;
} | null;

type AssignmentStatus =
  | "Active"
  | "Completed"
  | "Transferred";

type Assignment = {
  _id: string;
  student: PopulatedStudent;
  class: PopulatedClass;
  academicSession: string;
  assignedAt: string;
  status: AssignmentStatus;
  createdAt: string;
  updatedAt: string;
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  count?: number;
  message?: string;
};

type AssignmentForm = {
  studentId: string;
  classId: string;
  academicSession: string;
};

const initialForm: AssignmentForm = {
  studentId: "",
  classId: "",
  academicSession: "",
};

function getId(value: Record<string, unknown>): string {
  if (typeof value._id === "string") {
    return value._id;
  }

  if (typeof value.id === "string") {
    return value.id;
  }

  return "";
}

function getName(value: Record<string, unknown>): string {
  const firstName =
    typeof value.firstName === "string"
      ? value.firstName
      : "";

  const middleName =
    typeof value.middleName === "string"
      ? value.middleName
      : "";

  const lastName =
    typeof value.lastName === "string"
      ? value.lastName
      : "";

  const fullName = [
    firstName,
    middleName,
    lastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (fullName) {
    return fullName;
  }

  const possibleNames = [
    value.fullName,
    value.name,
    value.title,
    value.sessionName,
    value.className,
  ];

  const result = possibleNames.find(
    (item): item is string =>
      typeof item === "string" &&
      item.trim() !== "",
  );

  return result ?? "";
}

function getClassName(
  classItem: ClassOption,
): string {
  const name = classItem.name.trim();
  const section = classItem.section?.trim();

  if (name && section) {
    return `${name} ${section}`;
  }

  return name || section || "Unnamed Class";
}

/**
 * Safely formats a populated class.
 *
 * The API can return `class: null` when the referenced
 * Class document no longer exists. Never access `.section`
 * or `.name` without checking for null first.
 */
function getAssignmentClassName(
  classItem: PopulatedClass,
): string {
  if (!classItem) {
    return "Class not found";
  }

  const name = classItem.name?.trim() ?? "";
  const section = classItem.section?.trim() ?? "";

  if (name && section) {
    return `${name} ${section}`;
  }

  return name || section || "Unnamed Class";
}

function getStudentName(
  student: PopulatedStudent,
): string {
  if (!student) {
    return "Student not found";
  }

  const name = getName(
    student as unknown as Record<string, unknown>,
  );

  return name || "Unknown Student";
}

async function fetchJson<T>(
  url: string,
): Promise<ApiResponse<T>> {
  const response = await fetch(url, {
    cache: "no-store",
  });

  const json =
    (await response.json()) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(
      json.message ?? "Failed to load data",
    );
  }

  return json;
}

export default function ClassAssignmentsPage() {
  const [sessions, setSessions] =
    useState<SessionOption[]>([]);

  const [classes, setClasses] =
    useState<ClassOption[]>([]);

  const [students, setStudents] =
    useState<StudentOption[]>([]);

  const [assignments, setAssignments] =
    useState<Assignment[]>([]);

  const [form, setForm] =
    useState<AssignmentForm>(initialForm);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [showForm, setShowForm] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [selectedSession, setSelectedSession] =
    useState("");

  /**
   * Load academic sessions.
   */
  const loadSessions = useCallback(
    async () => {
      const json =
        await fetchJson<unknown[]>(
          "/api/academic-sessions",
        );

      if (!Array.isArray(json.data)) {
        setSessions([]);
        return;
      }

      const mapped: SessionOption[] =
        json.data
          .map((item) => {
            if (
              typeof item !== "object" ||
              item === null
            ) {
              return null;
            }

            const record =
              item as Record<string, unknown>;

            const id = getId(record);

            const name =
              typeof record.name === "string"
                ? record.name
                : typeof record.sessionName ===
                    "string"
                  ? record.sessionName
                  : "";

            if (!id || !name) {
              return null;
            }

            return {
              id,
              name,
            };
          })
          .filter(
            (
              item,
            ): item is SessionOption =>
              item !== null,
          );

      setSessions(mapped);
    },
    [],
  );

  /**
   * Load classes.
   */
  const loadClasses = useCallback(
    async () => {
      const json =
        await fetchJson<unknown[]>(
          "/api/classes",
        );

      if (!Array.isArray(json.data)) {
        setClasses([]);
        return;
      }

      const mapped: ClassOption[] =
        json.data.flatMap((item) => {
          if (
            typeof item !== "object" ||
            item === null
          ) {
            return [];
          }

          const record =
            item as Record<string, unknown>;

          const id = getId(record);

          const name =
            typeof record.name === "string"
              ? record.name
              : typeof record.className ===
                  "string"
                ? record.className
                : "";

          const academicSession =
            typeof record.academicSession ===
            "string"
              ? record.academicSession
              : "";

          if (!id || !name) {
            return [];
          }

          return [
            {
              id,
              name,
              academicSession,
              capacity:
                typeof record.capacity ===
                "number"
                  ? record.capacity
                  : undefined,
              status:
                typeof record.status ===
                "string"
                  ? record.status
                  : undefined,
              section:
                typeof record.section ===
                "string"
                  ? record.section
                  : undefined,
            },
          ];
        });

      setClasses(mapped);
    },
    [],
  );

  /**
   * Load students.
   */
  const loadStudents = useCallback(
    async () => {
      const json =
        await fetchJson<unknown[]>(
          "/api/students",
        );

      if (!Array.isArray(json.data)) {
        setStudents([]);
        return;
      }

      const mapped: StudentOption[] =
        json.data
          .map((item) => {
            if (
              typeof item !== "object" ||
              item === null
            ) {
              return null;
            }

            const record =
              item as Record<string, unknown>;

            const id = getId(record);
            const name = getName(record);

            if (!id || !name) {
              return null;
            }

            return {
              id,
              name,
              admissionNo:
                typeof record.admissionNo ===
                "string"
                  ? record.admissionNo
                  : undefined,
            };
          })
          .filter(
            (
              item,
            ): item is StudentOption =>
              item !== null,
          );

      setStudents(mapped);
    },
    [],
  );

  /**
   * Load assignments.
   *
   * The API is the Student → Class assignment API.
   */
  const loadAssignments = useCallback(
    async (session?: string) => {
      const query =
        session &&
        /^\d{4}\/\d{4}$/.test(session)
          ? `?academicSession=${encodeURIComponent(
              session,
            )}`
          : "";

      const json =
        await fetchJson<Assignment[]>(
          `/api/class-assignments${query}`,
        );

      setAssignments(
        Array.isArray(json.data)
          ? json.data
          : [],
      );
    },
    [],
  );

  /**
   * Initial loading.
   */
  const loadData = useCallback(
    async () => {
      try {
        setLoading(true);

        await Promise.all([
          loadSessions(),
          loadClasses(),
          loadStudents(),
          loadAssignments(),
        ]);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load data",
        );
      } finally {
        setLoading(false);
      }
    },
    [
      loadAssignments,
      loadClasses,
      loadSessions,
      loadStudents,
    ],
  );

  useEffect(() => {
    const runLoad = () => {
      void loadData();
    };

    queueMicrotask(runLoad);
  }, [loadData]);

  /**
   * Classes belonging to selected session.
   */
  const filteredClasses = useMemo(() => {
    if (!form.academicSession) {
      return classes;
    }

    return classes.filter(
      (item) =>
        item.academicSession ===
        form.academicSession,
    );
  }, [
    classes,
    form.academicSession,
  ]);

  /**
   * Assignment statistics.
   */
  const activeAssignments = useMemo(
    () =>
      assignments.filter(
        (item) => item.status === "Active",
      ).length,
    [assignments],
  );

  const completedAssignments = useMemo(
    () =>
      assignments.filter(
        (item) =>
          item.status === "Completed",
      ).length,
    [assignments],
  );

  const transferredAssignments = useMemo(
    () =>
      assignments.filter(
        (item) =>
          item.status === "Transferred",
      ).length,
    [assignments],
  );

  const uniqueStudents = useMemo(
    () =>
      new Set(
        assignments
          .map((item) => item.student?._id)
          .filter(Boolean),
      ).size,
    [assignments],
  );

  /**
   * Submit assignment.
   */
  const submitForm = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!form.studentId && !editingId) {
      toast.error("Please select a student");
      return;
    }

    if (!form.academicSession) {
      toast.error(
        "Please select an academic session",
      );
      return;
    }

    if (!form.classId) {
      toast.error("Please select a class");
      return;
    }

    const selectedClass = classes.find(
      (item) => item.id === form.classId,
    );

    if (!selectedClass) {
      toast.error("Selected class was not found");
      return;
    }

    if (
      selectedClass.academicSession !==
      form.academicSession
    ) {
      toast.error(
        "The selected class does not belong to the selected academic session",
      );
      return;
    }

    if (selectedClass.status === "Inactive") {
      toast.error(
        "The selected class is inactive",
      );
      return;
    }

    try {
      setSaving(true);

      const url = editingId
        ? `/api/class-assignments/${editingId}`
        : "/api/class-assignments";

      const method = editingId
        ? "PUT"
        : "POST";

      const body = editingId
        ? {
            classId: form.classId,
          }
        : {
            studentId: form.studentId,
            classId: form.classId,
            academicSession:
              form.academicSession,
          };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const json =
        (await response.json()) as ApiResponse<Assignment>;

      if (!response.ok) {
        throw new Error(
          json.message ??
            "Failed to save assignment",
        );
      }

      toast.success(
        editingId
          ? "Student class updated successfully"
          : "Student assigned to class successfully",
      );

      setForm(initialForm);
      setEditingId(null);
      setShowForm(false);

      await loadAssignments(
        selectedSession || undefined,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save assignment",
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * Edit an existing assignment.
   *
   * A missing populated class is handled safely.
   */
  const editAssignment = (
    assignment: Assignment,
  ) => {
    if (!assignment.student?._id) {
      toast.error(
        "This assignment has no valid student record",
      );
      return;
    }

    if (!assignment.class?._id) {
      toast.error(
        "The class linked to this assignment could not be found",
      );
      return;
    }

    setEditingId(assignment._id);

    setForm({
      studentId: assignment.student._id,
      classId: assignment.class._id,
      academicSession:
        assignment.academicSession,
    });

    setShowForm(true);
  };

  /**
   * Delete assignment.
   */
  const deleteAssignment = async (
    id: string,
  ) => {
    const confirmed = window.confirm(
      "Remove this student's class assignment?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(id);

      const response = await fetch(
        `/api/class-assignments/${id}`,
        {
          method: "DELETE",
        },
      );

      const json =
        (await response.json()) as ApiResponse<unknown>;

      if (!response.ok) {
        throw new Error(
          json.message ??
            "Failed to delete assignment",
        );
      }

      toast.success(
        "Class assignment removed successfully",
      );

      await loadAssignments(
        selectedSession || undefined,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete assignment",
      );
    } finally {
      setDeletingId(null);
    }
  };

  /**
   * Session filter.
   */
  const handleSessionFilter = async (
    value: string,
  ) => {
    setSelectedSession(value);

    try {
      await loadAssignments(
        value || undefined,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to filter assignments",
      );
    }
  };

  /**
   * Open the create form.
   */
  const openCreateForm = () => {
    setEditingId(null);

    setForm({
      ...initialForm,
      academicSession: selectedSession,
    });

    setShowForm(true);
  };

  /**
   * Close/reset form.
   */
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  };

  /**
   * Current editing assignment.
   */
  const editingAssignment = useMemo(
    () =>
      editingId
        ? assignments.find(
            (item) =>
              item._id === editingId,
          ) ?? null
        : null,
    [assignments, editingId],
  );

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw
            size={22}
            className="animate-spin"
          />
          <span>
            Loading class assignments...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Student Class Assignments
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Assign students to classes for each
            academic session.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Assign Student
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <GraduationCap size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Total Assignments
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {assignments.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <CheckCircle2 size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Active
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {activeAssignments}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <UserRound size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Students Assigned
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {uniqueStudents}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <CheckCircle2 size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Completed / Transferred
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {completedAssignments +
              transferredAssignments}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              Filter Assignments
            </h2>

            <p className="text-sm text-slate-500">
              View assignments for a specific
              academic session.
            </p>
          </div>

          <select
            value={selectedSession}
            onChange={(event) =>
              void handleSessionFilter(
                event.target.value,
              )
            }
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">
              All Academic Sessions
            </option>

            {sessions.map((session) => (
              <option
                key={session.id}
                value={session.name}
              >
                {session.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Student
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Admission No.
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Class
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Academic Session
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Status
                </th>

                <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {assignments.length > 0 ? (
                assignments.map((assignment) => (
                  <tr
                    key={assignment._id}
                    className="transition hover:bg-slate-50"
                  >
                    {/* Student */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                          <UserRound size={18} />
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">
                            {getStudentName(
                              assignment.student,
                            )}
                          </p>

                          {assignment.student?.gender && (
                            <p className="text-xs text-slate-500">
                              {
                                assignment.student
                                  .gender
                              }
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Admission Number */}
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {assignment.student?.admissionNo ??
                        "—"}
                    </td>

                    {/* Class */}
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">
                        {getAssignmentClassName(
                          assignment.class,
                        )}
                      </p>

                      {assignment.class?.status && (
                        <p className="mt-1 text-xs text-slate-500">
                          {assignment.class.status}
                        </p>
                      )}
                    </td>

                    {/* Academic Session */}
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {assignment.academicSession}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          assignment.status ===
                          "Active"
                            ? "bg-green-50 text-green-700"
                            : assignment.status ===
                                "Completed"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {assignment.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            editAssignment(
                              assignment,
                            )
                          }
                          disabled={
                            !assignment.class?._id
                          }
                          title={
                            assignment.class?._id
                              ? "Change class"
                              : "Class not found"
                          }
                          className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Edit3 size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void deleteAssignment(
                              assignment._id,
                            )
                          }
                          disabled={
                            deletingId ===
                            assignment._id
                          }
                          title="Remove assignment"
                          className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId ===
                          assignment._id ? (
                            <Loader2
                              size={17}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={17} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-14 text-center"
                  >
                    <div className="flex flex-col items-center justify-center">
                      <GraduationCap
                        size={42}
                        className="text-slate-300"
                      />

                      <p className="mt-3 font-medium text-slate-700">
                        No class assignments found
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Assign students to classes
                        to see them here.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assignment Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="font-semibold text-slate-900">
                  {editingId
                    ? "Change Student Class"
                    : "Assign Student to Class"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingId
                    ? "Move the student to another class within the same academic session."
                    : "Assign a student to a class for an academic session."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={submitForm}
              className="space-y-5 p-5"
            >
              {/* Student */}
              {!editingId && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Student
                  </label>

                  <select
                    value={form.studentId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        studentId:
                          event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    required
                  >
                    <option value="">
                      Select student
                    </option>

                    {students.map((student) => (
                      <option
                        key={student.id}
                        value={student.id}
                      >
                        {student.name}
                        {student.admissionNo
                          ? ` — ${student.admissionNo}`
                          : ""}
                      </option>
                    ))}
                  </select>

                  {students.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">
                      No students are available.
                    </p>
                  )}
                </div>
              )}

              {/* Editing Student */}
              {editingId && (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Student
                  </p>

                  <p className="mt-1 font-semibold text-slate-900">
                    {getStudentName(
                      editingAssignment?.student ??
                        null,
                    )}
                  </p>

                  {editingAssignment?.student
                    ?.admissionNo && (
                    <p className="mt-1 text-sm text-slate-500">
                      {
                        editingAssignment.student
                          .admissionNo
                      }
                    </p>
                  )}
                </div>
              )}

              {/* Academic Session */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Academic Session
                </label>

                {editingId ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
                    {form.academicSession ||
                      "Unknown session"}
                  </div>
                ) : (
                  <select
                    value={form.academicSession}
                    onChange={(event) => {
                      setForm((current) => ({
                        ...current,
                        academicSession:
                          event.target.value,
                        classId: "",
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    required
                  >
                    <option value="">
                      Select academic session
                    </option>

                    {sessions.map((session) => (
                      <option
                        key={session.id}
                        value={session.name}
                      >
                        {session.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Class */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Class
                </label>

                <select
                  value={form.classId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      classId:
                        event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  required
                >
                  <option value="">
                    Select class
                  </option>

                  {filteredClasses.map(
                    (classItem) => (
                      <option
                        key={classItem.id}
                        value={classItem.id}
                      >
                        {getClassName(classItem)}
                        {typeof classItem.capacity ===
                        "number"
                          ? ` — Capacity: ${classItem.capacity}`
                          : ""}
                      </option>
                    ),
                  )}
                </select>

                {form.academicSession &&
                  filteredClasses.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">
                      No classes are available
                      for this academic session.
                    </p>
                  )}
              </div>

              {/* Selected Class Preview */}
              {form.classId && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
                    Selected Class
                  </p>

                  <p className="mt-1 font-semibold text-slate-900">
                    {getClassName(
                      classes.find(
                        (item) =>
                          item.id ===
                          form.classId,
                      ) ?? {
                        id: "",
                        name: "Unknown Class",
                        academicSession:
                          form.academicSession,
                      },
                    )}
                  </p>

                  {(() => {
                    const selectedClass =
                      classes.find(
                        (item) =>
                          item.id ===
                          form.classId,
                      );

                    if (
                      !selectedClass ||
                      typeof selectedClass.capacity !==
                        "number"
                    ) {
                      return null;
                    }

                    return (
                      <p className="mt-1 text-xs text-slate-500">
                        Class capacity:{" "}
                        {selectedClass.capacity}
                      </p>
                    );
                  })()}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Class"
                      : "Assign Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}