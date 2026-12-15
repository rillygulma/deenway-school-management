"use client";

import Link from "next/link";
import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  UserRound,
} from "lucide-react";

interface ClassData {
  id: string;
  name: string;
  section: string;
  academicSession: string;
  classTeacher: string;
}

interface TimetableEntry {
  id: string;
  academicSession: string;
  day:
    | "Monday"
    | "Tuesday"
    | "Wednesday"
    | "Thursday"
    | "Friday";
  period: number;
  startTime: string;
  endTime: string;
  room?: string;
  subject?: {
    _id?: string;
    id?: string;
    name?: string;
    code?: string;
  };
  teacher?: {
    _id?: string;
    id?: string;
    fullName?: string;
    firstName?: string;
    middleName?: string;
    lastName?: string;
  };
}

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

function teacherName(
  teacher?: TimetableEntry["teacher"]
) {
  if (!teacher) {
    return "Teacher not assigned";
  }

  if (teacher.fullName) {
    return teacher.fullName;
  }

  return [
    teacher.firstName,
    teacher.middleName,
    teacher.lastName,
  ]
    .filter(Boolean)
    .join(" ");
}

export default function ClassTimetablePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [classData, setClassData] =
    useState<ClassData | null>(null);

  const [entries, setEntries] =
    useState<TimetableEntry[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

const loadTimetable = useCallback(async () => {
  try {
    setLoading(true);
    setError("");

    const [classResponse, timetableResponse] =
      await Promise.all([
        fetch(`/api/classes/${id}`, {
          cache: "no-store",
        }),

        fetch(`/api/timetables?classId=${id}`, {
          cache: "no-store",
        }),
      ]);

    const classResult: ApiResponse<ClassData> =
      await classResponse.json();

    const timetableResult: ApiResponse<TimetableEntry[]> =
      await timetableResponse.json();

    if (!classResponse.ok) {
      throw new Error(
        classResult.message || "Failed to load class."
      );
    }

    if (!timetableResponse.ok) {
      throw new Error(
        timetableResult.message ||
          "Failed to load timetable."
      );
    }

    setClassData(
      classResult.data
        ? {
            ...classResult.data,
            id:
              classResult.data.id ||
              (
                classResult.data as ClassData & {
                  _id?: string;
                }
              )._id ||
              "",
          }
        : null
    );

    setEntries(
      Array.isArray(timetableResult.data)
        ? timetableResult.data
        : []
    );
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Failed to load timetable."
    );
  } finally {
    setLoading(false);
  }
}, [id]);

  useEffect(() => {
  if (!id) return;

  const timer = window.setTimeout(() => {
    void loadTimetable();
  }, 0);

  return () => {
    window.clearTimeout(timer);
  };
}, [id, loadTimetable]);

  const timetableByDay = useMemo(() => {
    const result: Record<
      string,
      TimetableEntry[]
    > = {};

    for (const day of DAYS) {
      result[day] = entries
        .filter((entry) => entry.day === day)
        .sort(
          (a, b) => a.period - b.period
        );
    }

    return result;
  }, [entries]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 className="h-8 w-8 animate-spin text-[#1b5e3f]" />
          <p className="text-sm font-medium">
            Loading timetable...
          </p>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="p-6">
        <Link
          href="/admin-dashboard/classes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1b5e3f]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Classes
        </Link>

        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-semibold text-red-700">
            {error || "Class not found."}
          </p>

          <button
            type="button"
            onClick={() => void loadTimetable()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8faf9] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Link
              href="/admin-dashboard/classes"
              className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#1b5e3f]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Classes
            </Link>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
                <CalendarDays className="h-6 w-6" />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                  {classData.name}
                  {classData.section
                    ? ` - ${classData.section}`
                    : ""}
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                  {classData.academicSession} ·{" "}
                  {classData.classTeacher ||
                    "Class teacher not assigned"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void loadTimetable()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>

            <Link
              href={`/admin-dashboard/classes/${id}/timetable/new`}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1b5e3f] px-4 text-sm font-semibold text-white hover:bg-[#164c34]"
            >
              <Plus className="h-4 w-4" />
              Add Period
            </Link>
          </div>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
                <CalendarDays className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-medium text-gray-400">
                  Academic Session
                </p>

                <p className="font-bold text-gray-900">
                  {classData.academicSession}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Clock3 className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-medium text-gray-400">
                  Periods
                </p>

                <p className="font-bold text-gray-900">
                  {entries.length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <GraduationCap className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-medium text-gray-400">
                  Class Teacher
                </p>

                <p className="font-bold text-gray-900">
                  {classData.classTeacher ||
                    "Not assigned"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Empty */}
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <CalendarDays className="mx-auto h-12 w-12 text-gray-300" />

            <h2 className="mt-4 text-lg font-bold text-gray-800">
              No timetable entries
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              No timetable has been created for this class yet.
              Add the first subject period to start building the
              weekly timetable.
            </p>

            <Link
              href={`/admin-dashboard/classes/${id}/timetable/new`}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1b5e3f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#164c34]"
            >
              <Plus className="h-4 w-4" />
              Add First Period
            </Link>
          </div>
        ) : (
          /* Weekly timetable */
          <div className="grid gap-5 xl:grid-cols-5">
            {DAYS.map((day) => {
              const dayEntries =
                timetableByDay[day] || [];

              return (
                <section
                  key={day}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  <div className="border-b border-gray-100 bg-gray-50 px-4 py-4">
                    <h2 className="font-bold text-gray-900">
                      {day}
                    </h2>

                    <p className="mt-0.5 text-xs text-gray-400">
                      {dayEntries.length}{" "}
                      {dayEntries.length === 1
                        ? "period"
                        : "periods"}
                    </p>
                  </div>

                  <div className="space-y-3 p-3">
                    {dayEntries.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gray-200 px-3 py-8 text-center">
                        <p className="text-xs text-gray-400">
                          No classes
                        </p>
                      </div>
                    ) : (
                      dayEntries.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md bg-[#1b5e3f]/10 px-2 py-1 text-[11px] font-bold text-[#1b5e3f]">
                              Period {entry.period}
                            </span>

                            <span className="text-[11px] font-medium text-gray-400">
                              {entry.startTime} -{" "}
                              {entry.endTime}
                            </span>
                          </div>

                          <h3 className="mt-3 text-sm font-bold text-gray-900">
                            {entry.subject?.name ||
                              "Subject not assigned"}
                          </h3>

                          {entry.subject?.code && (
                            <p className="mt-0.5 text-xs text-gray-400">
                              {entry.subject.code}
                            </p>
                          )}

                          <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                            <UserRound className="h-3.5 w-3.5 shrink-0" />

                            <span className="truncate">
                              {teacherName(
                                entry.teacher
                              )}
                            </span>
                          </div>

                          {entry.room && (
                            <div className="mt-2 text-xs text-gray-400">
                              Room: {entry.room}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}