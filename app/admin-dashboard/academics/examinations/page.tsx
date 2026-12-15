
"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CalendarDays,
  Edit3,
  FileText,
  MapPin,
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

type ExaminationStatus =
  | "Scheduled"
  | "Completed"
  | "Cancelled";

type Examination = {
  _id: string;
  academicSessionId: string;
  classId: string;
  subjectId: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExaminationStatus;
  createdAt?: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

type FormState = {
  academicSessionId: string;
  classId: string;
  subjectId: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExaminationStatus;
};

const API_URL = "/api/exam-timetables";

const initialForm: FormState = {
  academicSessionId: "",
  classId: "",
  subjectId: "",
  date: "",
  startTime: "09:00",
  endTime: "11:00",
  venue: "",
  status: "Scheduled",
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const labelClass =
  "mb-2 block text-sm font-medium text-slate-700";

function getId(value: Record<string, unknown>): string {
  if (typeof value.id === "string") return value.id;
  if (typeof value._id === "string") return value._id;
  return "";
}

function getName(value: Record<string, unknown>): string {
  const possible = [
    value.name,
    value.className,
    value.sessionName,
    value.title,
    value.fullName,
  ];

  const result = possible.find(
    (item): item is string =>
      typeof item === "string" && item.trim() !== "",
  );

  return result ?? "";
}

function getDateInputValue(value: string): string {
  if (!value) return "";

  const datePart = value.slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

async function readResponse<T>(
  response: Response,
): Promise<ApiResponse<T>> {
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("The server returned an invalid response.");
  }
}

async function fetchOptions(url: string): Promise<Option[]> {
  const response = await fetch(url, {
    cache: "no-store",
  });

  const json = await readResponse<unknown[]>(response);

  if (!response.ok) {
    throw new Error(json.message ?? "Failed to load data.");
  }

  if (!Array.isArray(json.data)) return [];

  return json.data
    .map((item): Option | null => {
      if (typeof item !== "object" || item === null) {
        return null;
      }

      const record = item as Record<string, unknown>;

      const id = getId(record);
      const name = getName(record);

      if (!id || !name) return null;

      return { id, name };
    })
    .filter((item): item is Option => item !== null);
}

function isValidExamination(item: unknown): item is Examination {
  if (typeof item !== "object" || item === null) {
    return false;
  }

  const record = item as Record<string, unknown>;

  return (
    typeof record._id === "string" &&
    typeof record.academicSessionId === "string" &&
    typeof record.classId === "string" &&
    typeof record.subjectId === "string" &&
    typeof record.date === "string" &&
    typeof record.startTime === "string" &&
    typeof record.endTime === "string" &&
    typeof record.venue === "string" &&
    ["Scheduled", "Completed", "Cancelled"].includes(
      String(record.status),
    )
  );
}

export default function ExaminationsPage() {
  const [sessions, setSessions] = useState<Option[]>([]);
  const [classes, setClasses] = useState<Option[]>([]);
  const [subjects, setSubjects] = useState<Option[]>([]);

  const [examinations, setExaminations] = useState<Examination[]>([]);

  const [form, setForm] = useState<FormState>(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadExaminations = useCallback(async () => {
    const response = await fetch(API_URL, {
      cache: "no-store",
    });

    const json = await readResponse<unknown[]>(response);

    if (!response.ok) {
      throw new Error(
        json.message ?? "Failed to load examination schedules.",
      );
    }

    const records = Array.isArray(json.data)
      ? json.data.filter(isValidExamination)
      : [];

    setExaminations(records);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [sessionData, classData, subjectData] =
        await Promise.all([
          fetchOptions("/api/academic-sessions"),
          fetchOptions("/api/classes"),
          fetchOptions("/api/subjects"),
        ]);

      setSessions(sessionData);
      setClasses(classData);
      setSubjects(subjectData);

      await loadExaminations();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load examination data.",
      );
    } finally {
      setLoading(false);
    }
  }, [loadExaminations]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadData]);

  // Lookup maps
  const sessionMap = useMemo(
    () => new Map(sessions.map((item) => [item.id, item.name])),
    [sessions],
  );

  const classMap = useMemo(
    () => new Map(classes.map((item) => [item.id, item.name])),
    [classes],
  );

  const subjectMap = useMemo(
    () => new Map(subjects.map((item) => [item.id, item.name])),
    [subjects],
  );

  // Dashboard statistics
  const scheduledCount = useMemo(
    () =>
      examinations.filter(
        (item) => item.status === "Scheduled",
      ).length,
    [examinations],
  );

  const completedCount = useMemo(
    () =>
      examinations.filter(
        (item) => item.status === "Completed",
      ).length,
    [examinations],
  );

  const classesInvolved = useMemo(
    () =>
      new Set(
        examinations.map((item) => item.classId),
      ).size,
    [examinations],
  );

  // Reset form
  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  // Open new examination form
  const openCreateForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(true);
  };

  // Submit examination
  const submitForm = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (
      !form.academicSessionId ||
      !form.classId ||
      !form.subjectId ||
      !form.date ||
      !form.startTime ||
      !form.endTime ||
      !form.venue.trim()
    ) {
      toast.error("Please complete all required fields.");
      return;
    }

    if (form.endTime <= form.startTime) {
      toast.error("End time must be later than start time.");
      return;
    }

    try {
      setSaving(true);

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          venue: form.venue.trim(),
        }),
      });

      const json = await readResponse<Examination>(response);

      if (!response.ok) {
        const validationMessage = json.errors
          ? Object.values(json.errors)
              .flat()
              .find(
                (message): message is string =>
                  typeof message === "string",
              )
          : undefined;

        throw new Error(
          validationMessage ??
            json.message ??
            "Failed to save examination.",
        );
      }

      toast.success(
        editingId
          ? "Examination updated successfully."
          : "Examination scheduled successfully.",
      );

      resetForm();

      await loadExaminations();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save examination.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit examination
  const editExamination = (item: Examination) => {
    setEditingId(item._id);

    setForm({
      academicSessionId: item.academicSessionId,
      classId: item.classId,
      subjectId: item.subjectId,
      date: getDateInputValue(item.date),
      startTime: item.startTime,
      endTime: item.endTime,
      venue: item.venue,
      status: item.status,
    });

    setShowForm(true);
  };

  // Delete examination
  const deleteExamination = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this examination schedule?",
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const json = await readResponse<unknown>(response);

      if (!response.ok) {
        throw new Error(
          json.message ?? "Failed to delete examination.",
        );
      }

      toast.success("Examination deleted successfully.");

      await loadExaminations();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete examination.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Refresh examination schedules
  const refreshExaminations = async () => {
    try {
      await loadExaminations();
      toast.success("Examination schedules refreshed.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to refresh examinations.",
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <RefreshCw
          size={28}
          className="animate-spin text-slate-500"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Examination Timetable
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Schedule examinations by class, subject, date, time and venue.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshExaminations}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={18} />
            Schedule Examination
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FileText size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Total Examinations
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {examinations.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <CalendarDays size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Scheduled
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {scheduledCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <CalendarDays size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Completed
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <UserRound size={20} />
          </div>

          <p className="text-sm text-slate-500">
            Classes Involved
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {classesInvolved}
          </p>
        </div>
      </div>

      {/* Examination table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-slate-900">
              Examination Schedules
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {examinations.length} examination schedule(s) found
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-262.5">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Session
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Class
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Subject
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Date
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Time
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Venue
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                  Status
                </th>

                <th className="px-5 py-4 text-right text-xs font-semibold uppercase text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {examinations.length > 0 ? (
                examinations.map((item) => (
                  <tr
                    key={item._id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {sessionMap.get(item.academicSessionId) ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-900">
                      {classMap.get(item.classId) ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-800">
                      {subjectMap.get(item.subjectId) ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {new Date(item.date).toLocaleDateString(
                        "en-NG",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        },
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {item.startTime} - {item.endTime}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {item.venue}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.status === "Scheduled"
                            ? "bg-blue-50 text-blue-700"
                            : item.status === "Completed"
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => editExamination(item)}
                          title="Edit examination"
                          className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                        >
                          <Edit3 size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteExamination(item._id)}
                          disabled={deletingId === item._id}
                          title="Delete examination"
                          className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === item._id ? (
                            <RefreshCw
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
                    colSpan={8}
                    className="px-5 py-14 text-center"
                  >
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <CalendarDays size={23} />
                      </div>

                      <p className="font-medium text-slate-800">
                        No examination schedules found
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Create an examination schedule to get started.
                      </p>

                      <button
                        type="button"
                        onClick={openCreateForm}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                      >
                        <Plus size={16} />
                        Schedule Examination
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              resetForm();
            }
          }}
        >
          <div className="flex min-h-full items-start justify-center py-2 sm:items-center sm:py-5">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="examination-modal-title"
              className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]"
            >
              {/* Modal Header */}
              <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
                <div>
                  <h2
                    id="examination-modal-title"
                    className="text-lg font-bold text-slate-900 sm:text-xl"
                  >
                    {editingId
                      ? "Edit Examination"
                      : "Schedule Examination"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Enter the examination details below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  aria-label="Close modal"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={21} />
                </button>
              </div>

              {/* Scrollable Form */}
              <form
                onSubmit={submitForm}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                <div className="space-y-6 p-5 sm:p-6">
                  {/* Academic Information */}
                  <div>
                    <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                      Academic Information
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Academic Session *
                        </label>

                        <select
                          required
                          value={form.academicSessionId}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              academicSessionId: event.target.value,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="">Select academic session</option>

                          {sessions.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Class *
                        </label>

                        <select
                          required
                          value={form.classId}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              classId: event.target.value,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="">Select class</option>

                          {classes.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          Subject *
                        </label>

                        <select
                          required
                          value={form.subjectId}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              subjectId: event.target.value,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="">Select subject</option>

                          {subjects.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Examination Schedule */}
                  <div>
                    <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                      Examination Schedule
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Examination Date *
                        </label>

                        <input
                          type="date"
                          required
                          value={form.date}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              date: event.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Venue *
                        </label>

                        <input
                          type="text"
                          required
                          value={form.venue}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              venue: event.target.value,
                            }))
                          }
                          placeholder="e.g. Examination Hall"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Start Time *
                        </label>

                        <input
                          type="time"
                          required
                          value={form.startTime}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              startTime: event.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          End Time *
                        </label>

                        <input
                          type="time"
                          required
                          value={form.endTime}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              endTime: event.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Examination Status */}
                  <div>
                    <label className={labelClass}>
                      Examination Status
                    </label>

                    <select
                      value={form.status}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          status: event.target.value as ExaminationStatus,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                {/* Sticky Modal Footer */}
                <div className="sticky bottom-0 flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className="w-full rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {saving ? (
                      <>
                        <RefreshCw
                          size={16}
                          className="animate-spin"
                        />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CalendarDays size={16} />
                        {editingId
                          ? "Update Examination"
                          : "Schedule Examination"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
