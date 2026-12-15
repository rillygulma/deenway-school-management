"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Loader2,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { use, useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import Image from "next/image";

type ClassStatus = "Active" | "Inactive";

type AssignmentStatus =
  | "Active"
  | "Completed"
  | "Transferred";

interface SchoolClass {
  id: string;
  name: string;
  section: string;
  academicSession: string;
  classTeacher: string;
  capacity: number;
  status: ClassStatus;
  studentCount?: number;
}

interface Student {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  admissionNo: string;
  profileImage?: string;
  gender?: string;
  status?: string;
}

interface Assignment {
  id: string;
  academicSession: string;
  assignedAt: string;
  status: AssignmentStatus;
  student:
    | {
        _id: string;
        firstName: string;
        middleName?: string;
        lastName: string;
        admissionNo: string;
        profileImage?: string;
        gender?: string;
        status?: string;
      }
    | string;
  class:
    | {
        _id: string;
        name: string;
        section?: string;
        academicSession: string;
      }
    | string;
}

export default function AssignStudentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: classId } = use(params);

  const [schoolClass, setSchoolClass] =
    useState<SchoolClass | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>(
    []
  );

  const [loadingClass, setLoadingClass] = useState(true);
  const [loadingStudents, setLoadingStudents] =
    useState(true);
  const [loadingAssignments, setLoadingAssignments] =
    useState(true);

  const [search, setSearch] = useState("");

  const [selectedStudents, setSelectedStudents] =
    useState<Set<string>>(new Set());

  const [assigning, setAssigning] = useState(false);

  const [session, setSession] = useState("2026/2027");

  const fetchClass = useCallback(async () => {
    if (!classId) return;

    try {
      setLoadingClass(true);

      const response = await fetch(
        `/api/classes/${classId}`,
        {
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to load class"
        );
      }

      setSchoolClass(result.data);

      if (result.data?.academicSession) {
        setSession(result.data.academicSession);
      }
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load class"
      );
    } finally {
      setLoadingClass(false);
    }
  }, [classId]);

  const fetchStudents = useCallback(async () => {
    try {
      setLoadingStudents(true);

      const response = await fetch(
        "/api/students?status=Active",
        {
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to load students"
        );
      }

      const data = Array.isArray(result.data)
        ? result.data
        : [];

      setStudents(
        data.map(
          (student: {
            id?: string;
            _id?: string;
            firstName: string;
            middleName?: string;
            lastName: string;
            admissionNo: string;
            profileImage?: string;
            gender?: string;
            status?: string;
          }) => ({
            id: student.id || student._id || "",
            firstName: student.firstName,
            middleName: student.middleName,
            lastName: student.lastName,
            admissionNo: student.admissionNo,
            profileImage: student.profileImage,
            gender: student.gender,
            status: student.status,
          })
        )
      );
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load students"
      );
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  const fetchAssignments = useCallback(async () => {
    if (!classId) return;

    try {
      setLoadingAssignments(true);

      const response = await fetch(
        `/api/class-assignments?classId=${classId}&academicSession=${encodeURIComponent(
          session
        )}`,
        {
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to load class assignments"
        );
      }

      setAssignments(
        Array.isArray(result.data) ? result.data : []
      );
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load assignments"
      );
    } finally {
      setLoadingAssignments(false);
    }
  }, [classId, session]);

  useEffect(() => {
    if (!classId) return;

    const timeoutId = window.setTimeout(() => {
      void fetchClass();
      void fetchStudents();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [classId, fetchClass, fetchStudents]);

  useEffect(() => {
    if (!classId || !session) return;

    const timeoutId = window.setTimeout(() => {
      void fetchAssignments();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [classId, session, fetchAssignments]);

  const assignedStudentIds = useMemo(() => {
    const ids = new Set<string>();

    assignments.forEach((assignment) => {
      if (
        typeof assignment.student === "object" &&
        assignment.student?._id
      ) {
        ids.add(assignment.student._id);
      }
    });

    return ids;
  }, [assignments]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) => {
      const fullName = [
        student.firstName,
        student.middleName,
        student.lastName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        fullName.includes(query) ||
        student.admissionNo
          .toLowerCase()
          .includes(query)
      );
    });
  }, [students, search]);

  const selectableStudents = useMemo(() => {
    return filteredStudents.filter(
      (student) => !assignedStudentIds.has(student.id)
    );
  }, [filteredStudents, assignedStudentIds]);

  const capacityReached =
    schoolClass !== null &&
    assignments.length >= schoolClass.capacity;

  const toggleStudent = (studentId: string) => {
    if (assignedStudentIds.has(studentId)) return;

    setSelectedStudents((current) => {
      const next = new Set(current);

      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }

      return next;
    });
  };

  const selectAllVisible = () => {
    if (capacityReached) {
      toast.error("This class has reached its capacity");
      return;
    }

    const availableSlots =
      schoolClass!.capacity - assignments.length;

    const next = new Set(selectedStudents);

    for (const student of selectableStudents) {
      if (next.size >= availableSlots) break;

      next.add(student.id);
    }

    setSelectedStudents(next);
  };

  const clearSelection = () => {
    setSelectedStudents(new Set());
  };

  const assignSelectedStudents = async () => {
    if (!schoolClass) return;

    if (selectedStudents.size === 0) {
      toast.error("Select at least one student");
      return;
    }

    const availableSlots =
      schoolClass.capacity - assignments.length;

    if (selectedStudents.size > availableSlots) {
      toast.error(
        `Only ${availableSlots} ${
          availableSlots === 1 ? "place is" : "places are"
        } available in this class`
      );

      return;
    }

    try {
      setAssigning(true);

      const results = await Promise.all(
        Array.from(selectedStudents).map(
          async (studentId) => {
            const response = await fetch(
              "/api/class-assignments",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  studentId,
                  classId,
                  academicSession:
                    schoolClass.academicSession,
                }),
              }
            );

            const result = await response.json();

            return {
              studentId,
              success: response.ok,
              message:
                result.message ||
                "Assignment failed",
            };
          }
        )
      );

      const successful = results.filter(
        (result) => result.success
      );

      const failed = results.filter(
        (result) => !result.success
      );

      if (successful.length > 0) {
        toast.success(
          `${successful.length} ${
            successful.length === 1
              ? "student"
              : "students"
          } assigned successfully`
        );
      }

      if (failed.length > 0) {
        toast.error(
          `${failed.length} ${
            failed.length === 1
              ? "student could not"
              : "students could not"
          } be assigned`
        );
      }

      setSelectedStudents(new Set());

      await fetchAssignments();
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to assign students"
      );
    } finally {
      setAssigning(false);
    }
  };

  const removeAssignment = async (
    assignmentId: string
  ) => {
    const confirmed = window.confirm(
      "Remove this student's class assignment?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/class-assignments/${assignmentId}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to remove assignment"
        );
      }

      toast.success(
        "Student removed from class"
      );

      await fetchAssignments();
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to remove assignment"
      );
    }
  };

  if (loadingClass) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1b5e3f]" />

          <p className="mt-3 text-sm font-medium text-slate-600">
            Loading class...
          </p>
        </div>
      </div>
    );
  }

  if (!schoolClass) {
    return (
      <div className="min-h-screen bg-[#f8fafc] px-4 py-10">
        <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-red-500" />

          <h1 className="mt-4 text-lg font-bold text-slate-900">
            Class not found
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            The class you are trying to manage could not
            be found.
          </p>

          <Link
            href="/admin-dashboard/classes"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1b5e3f] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Classes
          </Link>
        </div>
      </div>
    );
  }

  const classLabel = schoolClass.section
    ? `${schoolClass.name} ${schoolClass.section}`
    : schoolClass.name;

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div>
          <Link
            href="/admin-dashboard/classes"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#1b5e3f]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Classes
          </Link>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
                <GraduationCap className="h-7 w-7" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900">
                    {classLabel}
                  </h1>

                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {schoolClass.status}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  {schoolClass.academicSession}
                  {schoolClass.classTeacher
                    ? ` • ${schoolClass.classTeacher}`
                    : ""}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <InfoCard
            label="Students Assigned"
            value={`${assignments.length} / ${schoolClass.capacity}`}
            icon={<Users className="h-5 w-5" />}
          />

          <InfoCard
            label="Available Spaces"
            value={Math.max(
              schoolClass.capacity - assignments.length,
              0
            ).toString()}
            icon={<UserPlus className="h-5 w-5" />}
          />

          <InfoCard
            label="Academic Session"
            value={schoolClass.academicSession}
            icon={<GraduationCap className="h-5 w-5" />}
          />
        </div>

        {/* Capacity warning */}
        {capacityReached && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

            <div>
              <p className="text-sm font-semibold text-amber-900">
                Class capacity reached
              </p>

              <p className="mt-1 text-sm text-amber-700">
                This class currently has{" "}
                {assignments.length} students, which
                matches its capacity of{" "}
                {schoolClass.capacity}.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          {/* Student selection */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Assign Students
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Select active students to assign to{" "}
                    {classLabel}.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {selectedStudents.size > 0 && (
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      Clear
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={selectAllVisible}
                    disabled={
                      capacityReached ||
                      selectableStudents.length === 0
                    }
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Select Available
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search name or admission number..."
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10"
                  />
                </div>

                <div className="relative">
                  <select
                    value={session}
                    onChange={(event) =>
                      setSession(event.target.value)
                    }
                    disabled
                    className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-600 outline-none"
                  >
                    <option value={schoolClass.academicSession}>
                      {schoolClass.academicSession}
                    </option>
                  </select>

                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              {selectedStudents.size > 0 && (
                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#1b5e3f]/5 px-4 py-3">
                  <p className="text-sm font-medium text-[#1b5e3f]">
                    {selectedStudents.size}{" "}
                    {selectedStudents.size === 1
                      ? "student"
                      : "students"}{" "}
                    selected
                  </p>

                  <button
                    type="button"
                    onClick={assignSelectedStudents}
                    disabled={assigning}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1b5e3f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#164d34] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {assigning ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}

                    {assigning
                      ? "Assigning..."
                      : "Assign Students"}
                  </button>
                </div>
              )}
            </div>

            <div className="max-h-[560px] overflow-y-auto">
              {loadingStudents ? (
                <div className="px-5 py-16 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#1b5e3f]" />

                  <p className="mt-3 text-sm text-slate-500">
                    Loading students...
                  </p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="px-5 py-16 text-center">
                  <Users className="mx-auto h-9 w-9 text-slate-300" />

                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    No students found
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Try a different name or admission
                    number.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const isAssigned =
                      assignedStudentIds.has(student.id);

                    const isSelected =
                      selectedStudents.has(student.id);

                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() =>
                          toggleStudent(student.id)
                        }
                        disabled={
                          isAssigned ||
                          (capacityReached &&
                            !isSelected)
                        }
                        className={`flex w-full items-center gap-3 px-5 py-3.5 text-left transition ${
                          isAssigned
                            ? "cursor-default bg-slate-50"
                            : isSelected
                              ? "bg-[#1b5e3f]/5"
                              : "hover:bg-slate-50"
                        } disabled:cursor-not-allowed`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            isAssigned
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : isSelected
                                ? "border-[#1b5e3f] bg-[#1b5e3f] text-white"
                                : "border-slate-300 bg-white"
                          }`}
                        >
                          {(isAssigned ||
                            isSelected) && (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </div>

                        <StudentAvatar
                          student={student}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {student.firstName}{" "}
                              {student.middleName
                                ? `${student.middleName} `
                                : ""}
                              {student.lastName}
                            </p>

                            {isAssigned && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Assigned
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {student.admissionNo}
                            {student.gender
                              ? ` • ${student.gender}`
                              : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Current students */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Current Students
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Students already assigned to this
                    class.
                  </p>
                </div>

                <div className="rounded-xl bg-[#1b5e3f]/10 px-3 py-2 text-sm font-bold text-[#1b5e3f]">
                  {assignments.length}
                </div>
              </div>
            </div>

            <div className="max-h-[560px] overflow-y-auto">
              {loadingAssignments ? (
                <div className="px-5 py-16 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#1b5e3f]" />

                  <p className="mt-3 text-sm text-slate-500">
                    Loading assignments...
                  </p>
                </div>
              ) : assignments.length === 0 ? (
                <div className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                    <UserPlus className="h-5 w-5 text-slate-400" />
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    No students assigned
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Select students from the left to
                    assign them to this class.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {assignments.map((assignment) => {
                    if (
                      typeof assignment.student !==
                      "object"
                    ) {
                      return null;
                    }

                    const student =
                      assignment.student;

                    return (
                      <div
                        key={assignment.id}
                        className="flex items-center gap-3 px-5 py-3.5"
                      >
                        <StudentAvatar
                          student={{
                            id: student._id,
                            firstName:
                              student.firstName,
                            middleName:
                              student.middleName,
                            lastName:
                              student.lastName,
                            admissionNo:
                              student.admissionNo,
                            profileImage:
                              student.profileImage,
                            gender: student.gender,
                            status: student.status,
                          }}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {student.firstName}{" "}
                            {student.middleName
                              ? `${student.middleName} `
                              : ""}
                            {student.lastName}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {student.admissionNo}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeAssignment(
                              assignment.id
                            )
                          }
                          title="Remove assignment"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            {label}
          </p>

          <p className="mt-1 truncate text-lg font-bold text-slate-900">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function StudentAvatar({
  student,
}: {
  student: Student;
}) {
  const initials =
    `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();

  return student.profileImage ? (
    <Image
      src={student.profileImage}
      alt={`${student.firstName} ${student.lastName}`}
      width={40}
      height={40}
      className="h-10 w-10 shrink-0 rounded-xl object-cover"
    />
  ) : (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1b5e3f]/10 text-xs font-bold text-[#1b5e3f]">
      {initials}
    </div>
  );
}