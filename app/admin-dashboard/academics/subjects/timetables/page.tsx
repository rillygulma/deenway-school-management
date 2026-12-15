"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CalendarDays,
  Clock3,
  Edit3,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

type Option = {
  id: string;
  name: string;
};

type TimetableEntry = {
  _id?: string;
  day:
    | "Monday"
    | "Tuesday"
    | "Wednesday"
    | "Thursday"
    | "Friday"
    | "Saturday";
  period: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  venue: string;
};

type Timetable = {
  _id: string;
  academicSessionId: string;
  classId: string;
  entries: TimetableEntry[];
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  message?: string;
};

const DAYS: TimetableEntry["day"][] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const emptyEntry: TimetableEntry = {
  day: "Monday",
  period: 1,
  startTime: "08:00",
  endTime: "08:40",
  subjectId: "",
  teacherId: "",
  venue: "",
};

function getId(value: Record<string, unknown>): string {
  if (typeof value.id === "string") {
    return value.id;
  }

  if (typeof value._id === "string") {
    return value._id;
  }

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

async function fetchOptions(url: string): Promise<Option[]> {
  const response = await fetch(url, {
    cache: "no-store",
  });

  const json = (await response.json()) as ApiResponse<unknown[]>;

  if (!response.ok) {
    throw new Error(
      json.message ?? "Failed to load data",
    );
  }

  if (!Array.isArray(json.data)) {
    return [];
  }

  return json.data
    .map((item) => {
      if (
        typeof item !== "object" ||
        item === null
      ) {
        return null;
      }

      const record = item as Record<
        string,
        unknown
      >;

      const id = getId(record);
      const name = getName(record);

      if (!id || !name) {
        return null;
      }

      return {
        id,
        name,
      };
    })
    .filter(
      (item): item is Option => item !== null,
    );
}

async function fetchTimetable(
  sessionId: string,
  classId: string,
): Promise<Timetable | null> {
  const params = new URLSearchParams({
    academicSessionId: sessionId,
    classId,
  });

  const response = await fetch(
    `/api/timetables?${params.toString()}`,
    {
      cache: "no-store",
    },
  );

  const json =
    (await response.json()) as ApiResponse<Timetable | null>;

  if (!response.ok) {
    throw new Error(
      json.message ?? "Failed to load timetable",
    );
  }

  return json.data ?? null;
}

export default function TimetablesPage() {
  const [sessions, setSessions] = useState<Option[]>([]);
  const [classes, setClasses] = useState<Option[]>([]);
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [teachers, setTeachers] = useState<Option[]>([]);

  const [sessionId, setSessionId] = useState("");
  const [classId, setClassId] = useState("");

  const [timetable, setTimetable] =
    useState<Timetable | null>(null);

  const [entries, setEntries] = useState<
    TimetableEntry[]
  >([]);

  const [entry, setEntry] =
    useState<TimetableEntry>(emptyEntry);

  const [editingIndex, setEditingIndex] =
    useState<number | null>(null);

  const [showModal, setShowModal] =
    useState(false);

  const [loading, setLoading] = useState(true);

  const [loadingTimetable, setLoadingTimetable] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(false);

  /*
   * Load sessions, classes, subjects and teachers.
   *
   * Important:
   * There are no synchronous state updates directly
   * inside the effect. State is updated only after
   * the asynchronous request resolves.
   */
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchOptions("/api/academic-sessions"),
      fetchOptions("/api/classes"),
      fetchOptions("/api/subjects"),
      fetchOptions("/api/teachers"),
    ])
      .then(
        ([
          sessionData,
          classData,
          subjectData,
          teacherData,
        ]) => {
          if (cancelled) {
            return;
          }

          setSessions(sessionData);
          setClasses(classData);
          setSubjects(subjectData);
          setTeachers(teacherData);
        },
      )
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Failed to load academic data";

        toast.error(message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /*
   * Load timetable whenever the selected session
   * or class changes.
   *
   * There are deliberately no synchronous setState
   * calls at the beginning of this effect.
   */
  useEffect(() => {
    if (!sessionId || !classId) {
      return;
    }

    let cancelled = false;

    fetchTimetable(sessionId, classId)
      .then((result) => {
        if (cancelled) {
          return;
        }

        setTimetable(result);
        setEntries(result?.entries ?? []);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Failed to load timetable";

        toast.error(message);

        setTimetable(null);
        setEntries([]);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingTimetable(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, classId]);

  const subjectMap = useMemo(() => {
    return new Map(
      subjects.map((subject) => [
        subject.id,
        subject.name,
      ]),
    );
  }, [subjects]);

  const teacherMap = useMemo(() => {
    return new Map(
      teachers.map((teacher) => [
        teacher.id,
        teacher.name,
      ]),
    );
  }, [teachers]);

  const selectedSessionName =
    sessions.find(
      (session) => session.id === sessionId,
    )?.name ?? "";

  const selectedClassName =
    classes.find(
      (item) => item.id === classId,
    )?.name ?? "";

  const handleSessionChange = (
    value: string,
  ) => {
    setSessionId(value);

    if (value && classId) {
      setLoadingTimetable(true);
    } else {
      setLoadingTimetable(false);
    }

    setTimetable(null);
    setEntries([]);
  };

  const handleClassChange = (
    value: string,
  ) => {
    setClassId(value);

    if (value && sessionId) {
      setLoadingTimetable(true);
    } else {
      setLoadingTimetable(false);
    }

    setTimetable(null);
    setEntries([]);
  };

  const openAddModal = () => {
    setEditingIndex(null);

    setEntry({
      ...emptyEntry,
      period: entries.length + 1,
    });

    setShowModal(true);
  };

  const editEntry = (index: number) => {
    const selectedEntry = entries[index];

    if (!selectedEntry) {
      return;
    }

    setEditingIndex(index);
    setEntry({
      ...selectedEntry,
    });

    setShowModal(true);
  };

  const removeEntry = (index: number) => {
    setEntries((current) =>
      current.filter(
        (_, currentIndex) =>
          currentIndex !== index,
      ),
    );
  };

  const addOrUpdateEntry = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!entry.subjectId) {
      toast.error("Please select a subject.");
      return;
    }

    if (!entry.teacherId) {
      toast.error("Please select a teacher.");
      return;
    }

    if (!entry.startTime || !entry.endTime) {
      toast.error(
        "Please enter the start and end time.",
      );
      return;
    }

    if (entry.startTime >= entry.endTime) {
      toast.error(
        "End time must be later than start time.",
      );
      return;
    }

    if (editingIndex !== null) {
      setEntries((current) =>
        current.map((item, index) =>
          index === editingIndex
            ? {
                ...entry,
                _id: item._id,
              }
            : item,
        ),
      );

      toast.success("Period updated.");
    } else {
      setEntries((current) => [
        ...current,
        {
          ...entry,
          _id: crypto.randomUUID(),
        },
      ]);

      toast.success("Period added.");
    }

    setEntry(emptyEntry);
    setEditingIndex(null);
    setShowModal(false);
  };

  const saveTimetable = async () => {
    if (!sessionId) {
      toast.error(
        "Please select an academic session.",
      );
      return;
    }

    if (!classId) {
      toast.error("Please select a class.");
      return;
    }

    if (entries.length === 0) {
      toast.error(
        "Please add at least one timetable period.",
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        academicSessionId: sessionId,
        classId,
        entries: entries.map((item) => ({
          day: item.day,
          period: item.period,
          startTime: item.startTime,
          endTime: item.endTime,
          subjectId: item.subjectId,
          teacherId: item.teacherId,
          venue: item.venue,
        })),
      };

      const isEditing = Boolean(
        timetable?._id,
      );

      const response = await fetch(
        isEditing
          ? `/api/timetables/${timetable?._id}`
          : "/api/timetables",
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const json =
        (await response.json()) as ApiResponse<Timetable>;

      if (!response.ok) {
        throw new Error(
          json.message ??
            "Failed to save timetable",
        );
      }

      if (json.data) {
        setTimetable(json.data);
        setEntries(json.data.entries ?? []);
      }

      toast.success(
        isEditing
          ? "Timetable updated successfully."
          : "Timetable created successfully.",
      );
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to save timetable";

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteTimetable = async () => {
    if (!timetable?._id) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this timetable?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeleting(true);

      const response = await fetch(
        `/api/timetables/${timetable._id}`,
        {
          method: "DELETE",
        },
      );

      const json =
        (await response.json()) as ApiResponse<null>;

      if (!response.ok) {
        throw new Error(
          json.message ??
            "Failed to delete timetable",
        );
      }

      setTimetable(null);
      setEntries([]);

      toast.success(
        "Timetable deleted successfully.",
      );
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to delete timetable";

      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const refreshTimetable = () => {
    if (!sessionId || !classId) {
      toast.error(
        "Please select a session and class first.",
      );
      return;
    }

    setLoadingTimetable(true);

    fetchTimetable(sessionId, classId)
      .then((result) => {
        setTimetable(result);
        setEntries(result?.entries ?? []);

        toast.success("Timetable refreshed.");
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to refresh timetable";

        toast.error(message);
      })
      .finally(() => {
        setLoadingTimetable(false);
      });
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex min-h-[400px] items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />

              <p className="text-sm font-medium text-slate-600">
                Loading academic data...
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100">
                  <CalendarDays className="h-6 w-6 text-blue-600" />
                </div>

                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    Class Timetables
                  </h1>

                  <p className="text-sm text-slate-500">
                    Create and manage class weekly
                    timetables.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              disabled={!sessionId || !classId}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Plus className="h-4 w-4" />
              Add Period
            </button>
          </div>
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="academicSession"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Academic Session
              </label>

              <select
                id="academicSession"
                value={sessionId}
                onChange={(event) =>
                  handleSessionChange(
                    event.target.value,
                  )
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Select academic session
                </option>

                {sessions.map((session) => (
                  <option
                    key={session.id}
                    value={session.id}
                  >
                    {session.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="class"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Class
              </label>

              <select
                id="class"
                value={classId}
                onChange={(event) =>
                  handleClassChange(
                    event.target.value,
                  )
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Select class
                </option>

                {classes.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Empty selection */}
        {!sessionId || !classId ? (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
            <CalendarDays className="mx-auto mb-4 h-12 w-12 text-slate-300" />

            <h2 className="text-lg font-semibold text-slate-800">
              Select a session and class
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Select an academic session and class
              above to view or create its timetable.
            </p>
          </section>
        ) : (
          <>
            {/* Timetable header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                    Weekly Timetable
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {selectedClassName}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {selectedSessionName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={refreshTimetable}
                    disabled={
                      loadingTimetable ||
                      saving ||
                      deleting
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        loadingTimetable
                          ? "animate-spin"
                          : ""
                      }`}
                    />
                    Refresh
                  </button>

                  {timetable && (
                    <button
                      type="button"
                      onClick={deleteTimetable}
                      disabled={
                        deleting || saving
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      {deleting
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Loading */}
            {loadingTimetable ? (
              <section className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                <RefreshCw className="mx-auto mb-4 h-10 w-10 animate-spin text-blue-600" />

                <p className="text-sm font-medium text-slate-600">
                  Loading timetable...
                </p>
              </section>
            ) : entries.length === 0 ? (
              <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
                <Clock3 className="mx-auto mb-4 h-12 w-12 text-slate-300" />

                <h2 className="text-lg font-semibold text-slate-800">
                  No timetable periods
                </h2>

                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  This class does not have any
                  timetable periods yet.
                </p>

                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" />
                  Add First Period
                </button>
              </section>
            ) : (
              <>
                {/* Timetable table */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[950px] text-left">
                      <thead className="border-b border-slate-200 bg-slate-50">
                        <tr>
                          <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Day
                          </th>

                          <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Period
                          </th>

                          <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Time
                          </th>

                          <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Subject
                          </th>

                          <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Teacher
                          </th>

                          <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Venue
                          </th>

                          <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                            Actions
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {entries.map(
                          (item, index) => (
                            <tr
                              key={
                                item._id ??
                                `${item.day}-${item.period}-${index}`
                              }
                              className="transition hover:bg-slate-50"
                            >
                              <td className="px-5 py-4">
                                <span className="font-semibold text-slate-800">
                                  {item.day}
                                </span>
                              </td>

                              <td className="px-5 py-4">
                                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-blue-50 px-2 text-sm font-bold text-blue-700">
                                  {item.period}
                                </span>
                              </td>

                              <td className="px-5 py-4">
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                  <Clock3 className="h-4 w-4 text-slate-400" />
                                  {item.startTime} –{" "}
                                  {item.endTime}
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                <span className="font-medium text-slate-800">
                                  {subjectMap.get(
                                    item.subjectId,
                                  ) ??
                                    "Unknown subject"}
                                </span>
                              </td>

                              <td className="px-5 py-4">
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                  <UserRound className="h-4 w-4 text-slate-400" />

                                  {teacherMap.get(
                                    item.teacherId,
                                  ) ??
                                    "Unknown teacher"}
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                  <MapPin className="h-4 w-4 text-slate-400" />

                                  {item.venue ||
                                    "Not specified"}
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      editEntry(
                                        index,
                                      )
                                    }
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                                    title="Edit period"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeEntry(
                                        index,
                                      )
                                    }
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-500 transition hover:bg-red-50"
                                    title="Remove period"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Save */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={saveTimetable}
                    disabled={
                      saving ||
                      deleting ||
                      entries.length === 0
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <Save className="h-4 w-4" />

                    {saving
                      ? "Saving..."
                      : timetable
                        ? "Update Timetable"
                        : "Save Timetable"}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Period Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingIndex !== null
                    ? "Edit Timetable Period"
                    : "Add Timetable Period"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Configure the subject, teacher and
                  time for this period.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowModal(false)
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal form */}
            <form
              onSubmit={addOrUpdateEntry}
              className="space-y-5 p-5"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Day */}
                <div>
                  <label
                    htmlFor="day"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Day
                  </label>

                  <select
                    id="day"
                    value={entry.day}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        day: event.target
                          .value as TimetableEntry["day"],
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {DAYS.map((day) => (
                      <option
                        key={day}
                        value={day}
                      >
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Period */}
                <div>
                  <label
                    htmlFor="period"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Period Number
                  </label>

                  <input
                    id="period"
                    type="number"
                    min={1}
                    value={entry.period}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        period:
                          Number(
                            event.target.value,
                          ) || 1,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Start time */}
                <div>
                  <label
                    htmlFor="startTime"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Start Time
                  </label>

                  <input
                    id="startTime"
                    type="time"
                    value={entry.startTime}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        startTime:
                          event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* End time */}
                <div>
                  <label
                    htmlFor="endTime"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    End Time
                  </label>

                  <input
                    id="endTime"
                    type="time"
                    value={entry.endTime}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        endTime:
                          event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Subject */}
                <div>
                  <label
                    htmlFor="subject"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Subject
                  </label>

                  <select
                    id="subject"
                    value={entry.subjectId}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        subjectId:
                          event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">
                      Select subject
                    </option>

                    {subjects.map((subject) => (
                      <option
                        key={subject.id}
                        value={subject.id}
                      >
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Teacher */}
                <div>
                  <label
                    htmlFor="teacher"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Teacher
                  </label>

                  <select
                    id="teacher"
                    value={entry.teacherId}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        teacherId:
                          event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">
                      Select teacher
                    </option>

                    {teachers.map((teacher) => (
                      <option
                        key={teacher.id}
                        value={teacher.id}
                      >
                        {teacher.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Venue */}
                <div className="md:col-span-2">
                  <label
                    htmlFor="venue"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Venue
                  </label>

                  <input
                    id="venue"
                    type="text"
                    value={entry.venue}
                    onChange={(event) =>
                      setEntry((current) => ({
                        ...current,
                        venue:
                          event.target.value,
                      }))
                    }
                    placeholder="e.g. Classroom 1, ICT Lab"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Modal actions */}
              <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={() =>
                    setShowModal(false)
                  }
                  className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  {editingIndex !== null ? (
                    <>
                      <Edit3 className="h-4 w-4" />
                      Update Period
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add Period
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}