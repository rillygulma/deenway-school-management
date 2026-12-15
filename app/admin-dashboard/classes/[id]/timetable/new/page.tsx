"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  DoorOpen,
  GraduationCap,
  Loader2,
  Save,
  UserRound,
} from "lucide-react";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "react-hot-toast";

type TimetableDay =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday";

interface SchoolClass {
  id: string;
  name: string;
  section?: string;
  academicSession: string;
}

interface Subject {
  id: string;
  name: string;
  code: string;
  category?: "Core" | "Elective" | "Religious" | "Other";
  status?: "Active" | "Inactive";
}

interface Teacher {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  fullName: string;
  employeeId: string;
  status: "Active" | "Inactive";
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface ApiClass extends Partial<SchoolClass> {
  id?: string;
  _id?: string;
  name?: string;
  section?: string;
  academicSession?: string;
}

interface ApiSubject extends Partial<Subject> {
  id?: string;
  _id?: string;
  name?: string;
  code?: string;
  category?: Subject["category"];
  status?: Subject["status"];
}

interface ApiTeacher extends Partial<Teacher> {
  id?: string;
  _id?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  fullName?: string;
  employeeId?: string;
  status?: Teacher["status"];
}

interface FormState {
  subjectId: string;
  teacherId: string;
  day: TimetableDay | "";
  period: string;
  startTime: string;
  endTime: string;
  room: string;
}

const DAYS: TimetableDay[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const INITIAL_FORM: FormState = {
  subjectId: "",
  teacherId: "",
  day: "",
  period: "",
  startTime: "",
  endTime: "",
  room: "",
};

function normalizeClass(item: ApiClass): SchoolClass | null {
  const id = item.id ?? item._id;

  if (!id || !item.name || !item.academicSession) {
    return null;
  }

  return {
    id: String(id),
    name: item.name,
    section: item.section ?? "",
    academicSession: item.academicSession,
  };
}

function normalizeSubject(item: ApiSubject): Subject | null {
  const id = item.id ?? item._id;

  if (!id || !item.name || !item.code) {
    return null;
  }

  return {
    id: String(id),
    name: item.name,
    code: item.code,
    category: item.category,
    status: item.status,
  };
}

function normalizeTeacher(item: ApiTeacher): Teacher | null {
  const id = item.id ?? item._id;

  if (!id || !item.fullName) {
    return null;
  }

  return {
    id: String(id),
    firstName: item.firstName ?? "",
    middleName: item.middleName ?? "",
    lastName: item.lastName ?? "",
    fullName: item.fullName,
    employeeId: item.employeeId ?? "",
    status: item.status ?? "Active",
  };
}

export default function NewTimetablePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const classId = params?.id;

  const [classItem, setClassItem] =
    useState<SchoolClass | null>(null);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  const [form, setForm] =
    useState<FormState>(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const classLabel = useMemo(() => {
    if (!classItem) return "Class";

    return classItem.section
      ? `${classItem.name} - ${classItem.section}`
      : classItem.name;
  }, [classItem]);

  const loadData = useCallback(async () => {
    if (!classId) {
      setError("Invalid class ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [classesResponse, subjectsResponse, teachersResponse] =
        await Promise.all([
          fetch("/api/classes", {
            method: "GET",
            cache: "no-store",
          }),
          fetch("/api/subjects?status=Active", {
            method: "GET",
            cache: "no-store",
          }),
          fetch("/api/teachers?status=Active", {
            method: "GET",
            cache: "no-store",
          }),
        ]);

      if (!classesResponse.ok) {
        throw new Error("Failed to load classes.");
      }

      if (!subjectsResponse.ok) {
        throw new Error("Failed to load subjects.");
      }

      if (!teachersResponse.ok) {
        throw new Error("Failed to load teachers.");
      }

      const classesJson =
        (await classesResponse.json()) as ApiResponse<
          ApiClass[] | { data?: ApiClass[] }
        >;

      const subjectsJson =
        (await subjectsResponse.json()) as ApiResponse<
          ApiSubject[]
        >;

      const teachersJson =
        (await teachersResponse.json()) as ApiResponse<
          ApiTeacher[]
        >;

      /*
       * The classes API may return:
       *
       * data: [...]
       *
       * or:
       *
       * data: {
       *   data: [...]
       * }
       *
       * This keeps the page tolerant of either response shape.
       */
      let rawClasses: ApiClass[] = [];

      if (Array.isArray(classesJson.data)) {
        rawClasses = classesJson.data;
      } else if (
        classesJson.data &&
        typeof classesJson.data === "object" &&
        "data" in classesJson.data &&
        Array.isArray(classesJson.data.data)
      ) {
        rawClasses = classesJson.data.data;
      }

      const normalizedClasses = rawClasses
        .map(normalizeClass)
        .filter(
          (item): item is SchoolClass => item !== null,
        );

      const selectedClass = normalizedClasses.find(
        (item) => item.id === String(classId),
      );

      if (!selectedClass) {
        throw new Error("Class not found.");
      }

      setClassItem(selectedClass);

      const normalizedSubjects = (
        Array.isArray(subjectsJson.data)
          ? subjectsJson.data
          : []
      )
        .map(normalizeSubject)
        .filter(
          (item): item is Subject => item !== null,
        );

      const normalizedTeachers = (
        Array.isArray(teachersJson.data)
          ? teachersJson.data
          : []
      )
        .map(normalizeTeacher)
        .filter(
          (item): item is Teacher => item !== null,
        );

      setSubjects(normalizedSubjects);
      setTeachers(normalizedTeachers);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load timetable data.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadData]);

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const validateForm = (): string | null => {
    if (!classItem) {
      return "Class information is unavailable.";
    }

    if (!form.subjectId) {
      return "Please select a subject.";
    }

    if (!form.teacherId) {
      return "Please select a teacher.";
    }

    if (!form.day) {
      return "Please select a day.";
    }

    if (!form.period) {
      return "Please enter the period number.";
    }

    const period = Number(form.period);

    if (!Number.isInteger(period) || period < 1) {
      return "Period must be a whole number greater than 0.";
    }

    if (!form.startTime) {
      return "Please enter the start time.";
    }

    if (!form.endTime) {
      return "Please enter the end time.";
    }

    if (form.startTime >= form.endTime) {
      return "End time must be later than start time.";
    }

    return null;
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      toast.error(validationError);
      return;
    }

    if (!classItem || !form.day) {
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        classId: classItem.id,
        subjectId: form.subjectId,
        teacherId: form.teacherId,
        academicSession: classItem.academicSession,
        day: form.day,
        period: Number(form.period),
        startTime: form.startTime,
        endTime: form.endTime,
        room: form.room.trim(),
      };

      const response = await fetch("/api/timetables", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as ApiResponse<unknown>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to create timetable entry.",
        );
      }

      toast.success(
        "Timetable entry created successfully.",
      );

      router.push(
        `/admin-dashboard/classes/${classItem.id}/timetable`,
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to create timetable entry.";

      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-600">
          <Loader2 className="h-8 w-8 animate-spin text-red-700" />
          <p className="text-sm">
            Loading timetable information...
          </p>
        </div>
      </div>
    );
  }

  if (error || !classItem) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
            <CalendarDays className="h-6 w-6 text-red-700" />
          </div>

          <h1 className="text-xl font-bold text-gray-900">
            Unable to load class
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            {error || "The requested class could not be found."}
          </p>

          <Link
            href="/admin-dashboard/classes"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Classes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-6">
          <Link
            href={`/admin-dashboard/classes/${classItem.id}/timetable`}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-red-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Timetable
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100">
                  <CalendarDays className="h-6 w-6 text-red-700" />
                </div>

                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                    Add Timetable Entry
                  </h1>

                  <p className="mt-1 text-sm text-gray-500">
                    Create a new timetable period for{" "}
                    <span className="font-medium text-gray-700">
                      {classLabel}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Class Information */}
        <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-red-700" />

            <h2 className="font-semibold text-gray-900">
              Class Information
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Class
              </p>

              <p className="mt-1 font-semibold text-gray-900">
                {classItem.name}
                {classItem.section
                  ? ` - ${classItem.section}`
                  : ""}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Academic Session
              </p>

              <p className="mt-1 font-semibold text-gray-900">
                {classItem.academicSession}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Timetable Days
              </p>

              <p className="mt-1 font-semibold text-gray-900">
                Monday - Friday
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-gray-200 bg-white shadow-sm"
        >
          <div className="border-b border-gray-200 px-5 py-5 sm:px-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Timetable Details
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Assign a subject and teacher to a specific period.
            </p>
          </div>

          <div className="space-y-6 p-5 sm:p-6">
            {/* Subject + Teacher */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="subjectId"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Subject
                  <span className="ml-1 text-red-600">*</span>
                </label>

                <div className="relative">
                  <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <select
                    id="subjectId"
                    value={form.subjectId}
                    onChange={(event) =>
                      updateField(
                        "subjectId",
                        event.target.value,
                      )
                    }
                    disabled={submitting}
                    className="w-full appearance-none rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                  >
                    <option value="">
                      Select subject
                    </option>

                    {subjects.map((subject) => (
                      <option
                        key={subject.id}
                        value={subject.id}
                      >
                        {subject.code} - {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                {subjects.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No active subjects are available.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="teacherId"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Teacher
                  <span className="ml-1 text-red-600">*</span>
                </label>

                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <select
                    id="teacherId"
                    value={form.teacherId}
                    onChange={(event) =>
                      updateField(
                        "teacherId",
                        event.target.value,
                      )
                    }
                    disabled={submitting}
                    className="w-full appearance-none rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                  >
                    <option value="">
                      Select teacher
                    </option>

                    {teachers.map((teacher) => (
                      <option
                        key={teacher.id}
                        value={teacher.id}
                      >
                        {teacher.fullName}
                        {teacher.employeeId
                          ? ` (${teacher.employeeId})`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {teachers.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No active teachers are available.
                  </p>
                )}
              </div>
            </div>

            {/* Day + Period */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="day"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Day
                  <span className="ml-1 text-red-600">*</span>
                </label>

                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <select
                    id="day"
                    value={form.day}
                    onChange={(event) =>
                      updateField(
                        "day",
                        event.target.value as TimetableDay | "",
                      )
                    }
                    disabled={submitting}
                    className="w-full appearance-none rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                  >
                    <option value="">
                      Select day
                    </option>

                    {DAYS.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="period"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Period
                  <span className="ml-1 text-red-600">*</span>
                </label>

                <input
                  id="period"
                  type="number"
                  min={1}
                  step={1}
                  value={form.period}
                  onChange={(event) =>
                    updateField(
                      "period",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 1"
                  disabled={submitting}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  The period number determines the order of classes for
                  the selected day.
                </p>
              </div>
            </div>

            {/* Time */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-red-700" />

                <h3 className="text-sm font-semibold text-gray-900">
                  Period Time
                </h3>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="startTime"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Start Time
                    <span className="ml-1 text-red-600">*</span>
                  </label>

                  <input
                    id="startTime"
                    type="time"
                    value={form.startTime}
                    onChange={(event) =>
                      updateField(
                        "startTime",
                        event.target.value,
                      )
                    }
                    disabled={submitting}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="endTime"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    End Time
                    <span className="ml-1 text-red-600">*</span>
                  </label>

                  <input
                    id="endTime"
                    type="time"
                    value={form.endTime}
                    onChange={(event) =>
                      updateField(
                        "endTime",
                        event.target.value,
                      )
                    }
                    disabled={submitting}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                  />
                </div>
              </div>
            </div>

            {/* Room */}
            <div>
              <label
                htmlFor="room"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Room
                <span className="ml-2 text-xs font-normal text-gray-400">
                  Optional
                </span>
              </label>

              <div className="relative">
                <DoorOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                  id="room"
                  type="text"
                  value={form.room}
                  onChange={(event) =>
                    updateField(
                      "room",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. Room 12, Science Lab"
                  disabled={submitting}
                  className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                />
              </div>
            </div>

            {/* Summary */}
            {form.subjectId &&
              form.teacherId &&
              form.day &&
              form.period &&
              form.startTime &&
              form.endTime && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />

                    <div>
                      <p className="text-sm font-semibold text-green-900">
                        Timetable entry preview
                      </p>

                      <p className="mt-1 text-sm text-green-800">
                        {
                          subjects.find(
                            (subject) =>
                              subject.id === form.subjectId,
                          )?.name
                        }{" "}
                        •{" "}
                        {
                          teachers.find(
                            (teacher) =>
                              teacher.id === form.teacherId,
                          )?.fullName
                        }
                      </p>

                      <p className="mt-1 text-xs text-green-700">
                        {form.day} • Period{" "}
                        {form.period} • {form.startTime} -{" "}
                        {form.endTime}
                        {form.room
                          ? ` • ${form.room}`
                          : ""}
                      </p>
                    </div>
                  </div>
                </div>
              )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-5 py-5 sm:flex-row sm:items-center sm:justify-end sm:px-6">
            <Link
              href={`/admin-dashboard/classes/${classItem.id}/timetable`}
              className="inline-flex items-center justify-center rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Timetable Entry
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
