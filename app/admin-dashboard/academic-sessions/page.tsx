"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  CalendarDays,
  CheckCircle2,
  CircleOff,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { toast } from "react-hot-toast";

interface AcademicSession {
  _id: string;
  id?: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
  isCurrent: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface SessionForm {
  name: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
  isCurrent: boolean;
}

const initialForm: SessionForm = {
  name: "",
  startDate: "",
  endDate: "",
  status: "Active",
  isCurrent: false,
};

export default function AcademicSessionsPage() {
  const [sessions, setSessions] = useState<
    AcademicSession[]
  >([]);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<
    string | null
  >(null);

  const [showModal, setShowModal] = useState(false);

  const [editingSession, setEditingSession] =
    useState<AcademicSession | null>(null);

  const [form, setForm] =
    useState<SessionForm>({
      ...initialForm,
    });

  const [search, setSearch] = useState("");

  /**
   * Get the actual MongoDB ID from a session.
   *
   * The API returns both `_id` and `id`, but
   * `_id` is preferred.
   */
  const getSessionId = (
    session: AcademicSession
  ): string => {
    return session._id || session.id || "";
  };

  /**
   * Load all academic sessions.
   */
  const loadSessions = useCallback(async () => {
    try {
      const response = await fetch(
        "/api/academic-sessions",
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to fetch academic sessions"
        );
      }

      setSessions(result.data ?? []);
    } catch (error) {
      console.error(
        "Load academic sessions error:",
        error
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load academic sessions"
      );
    }
  }, []);

  /**
   * Initial page load.
   */
  useEffect(() => {
    let cancelled = false;

    const fetchSessions = async () => {
      try {
        const response = await fetch(
          "/api/academic-sessions",
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
              "Failed to fetch academic sessions"
          );
        }

        if (!cancelled) {
          setSessions(result.data ?? []);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.error(
          "Initial academic sessions load error:",
          error
        );

        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load academic sessions"
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchSessions();

    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Open create modal.
   */
  const openCreateModal = () => {
    setEditingSession(null);

    setForm({
      ...initialForm,
    });

    setShowModal(true);
  };

  /**
   * Open edit modal.
   */
  const openEditModal = (
    session: AcademicSession
  ) => {
    const sessionId = getSessionId(session);

    if (!sessionId) {
      toast.error(
        "Unable to edit this session because its ID is missing."
      );
      return;
    }

    setEditingSession({
      ...session,
      _id: sessionId,
    });

    setForm({
      name: session.name,

      startDate: session.startDate
        ? new Date(session.startDate)
            .toISOString()
            .slice(0, 10)
        : "",

      endDate: session.endDate
        ? new Date(session.endDate)
            .toISOString()
            .slice(0, 10)
        : "",

      status: session.status,

      isCurrent: session.isCurrent,
    });

    setShowModal(true);
  };

  /**
   * Close modal.
   */
  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);

    setEditingSession(null);

    setForm({
      ...initialForm,
    });
  };

  /**
   * Handle form fields.
   */
  const handleChange = (
    field: keyof SessionForm,
    value: string | boolean
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /**
   * Create / update academic session.
   */
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const name = form.name.trim();

    if (!name) {
      toast.error(
        "Academic session name is required"
      );
      return;
    }

    if (!form.startDate) {
      toast.error("Start date is required");
      return;
    }

    if (!form.endDate) {
      toast.error("End date is required");
      return;
    }

    const startDate = new Date(form.startDate);
    const endDate = new Date(form.endDate);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      toast.error(
        "Please provide valid start and end dates."
      );
      return;
    }

    if (endDate < startDate) {
      toast.error(
        "End date cannot be before start date"
      );
      return;
    }

    const sessionId = editingSession
      ? getSessionId(editingSession)
      : "";

    if (editingSession && !sessionId) {
      toast.error(
        "Unable to update academic session because the session ID is missing."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name,
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
        isCurrent: form.isCurrent,
      };

      const isEditing = Boolean(editingSession);

      const url = isEditing
        ? `/api/academic-sessions/${sessionId}`
        : "/api/academic-sessions";

      const method = isEditing ? "PUT" : "POST";

      console.log(
        "Academic session request:",
        {
          method,
          url,
          payload,
        }
      );

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to save academic session"
        );
      }

      toast.success(
        isEditing
          ? "Academic session updated successfully"
          : "Academic session created successfully"
      );

      /**
       * Reset modal directly instead of calling
       * closeModal() while saving is still true.
       */
      setShowModal(false);

      setEditingSession(null);

      setForm({
        ...initialForm,
      });

      await loadSessions();
    } catch (error) {
      console.error(
        "Save academic session error:",
        error
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save academic session"
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * Delete academic session.
   */
  const handleDelete = async (
    session: AcademicSession
  ) => {
    const sessionId = getSessionId(session);

    if (!sessionId) {
      toast.error(
        "Unable to delete this session because its ID is missing."
      );
      return;
    }

    if (session.isCurrent) {
      toast.error(
        "The current academic session cannot be deleted"
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${session.name}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeleting(sessionId);

      const response = await fetch(
        `/api/academic-sessions/${sessionId}`,
        {
          method: "DELETE",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to delete academic session"
        );
      }

      toast.success(
        "Academic session deleted successfully"
      );

      await loadSessions();
    } catch (error) {
      console.error(
        "Delete academic session error:",
        error
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete academic session"
      );
    } finally {
      setDeleting(null);
    }
  };

  /**
   * Search.
   */
  const filteredSessions =
    sessions.filter((session) =>
      session.name
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  /**
   * Statistics.
   */
  const activeCount = sessions.filter(
    (session) => session.status === "Active"
  ).length;

  const currentSession = sessions.find(
    (session) => session.isCurrent
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                <CalendarDays size={22} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Academic Sessions
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                  Manage academic years and current
                  school sessions.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void loadSessions();
              }}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus size={18} />
              Add Session
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Total Sessions
                </p>

                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {sessions.length}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <CalendarDays size={20} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Active Sessions
                </p>

                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {activeCount}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
                <CheckCircle2 size={20} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-500">
                  Current Session
                </p>

                <p className="mt-2 truncate text-lg font-bold text-gray-900">
                  {currentSession?.name ||
                    "Not set"}
                </p>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <CheckCircle2 size={20} />
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="relative max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search academic sessions..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <Loader2
                  size={20}
                  className="animate-spin"
                />

                Loading academic sessions...
              </div>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                <CalendarDays size={25} />
              </div>

              <h3 className="text-base font-semibold text-gray-900">
                No academic sessions found
              </h3>

              <p className="mt-1 max-w-md text-sm text-gray-500">
                {search
                  ? "No academic session matches your search."
                  : "Create your first academic session to get started."}
              </p>

              {!search && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus size={17} />
                  Add Session
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Academic Session
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Start Date
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      End Date
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Current
                    </th>

                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredSessions.map(
                    (session) => {
                      const sessionId =
                        getSessionId(session);

                      return (
                        <tr
                          key={sessionId}
                          className="transition hover:bg-gray-50"
                        >
                          <td className="px-5 py-4">
                            <div className="font-semibold text-gray-900">
                              {session.name}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm text-gray-600">
                            {formatDate(
                              session.startDate
                            )}
                          </td>

                          <td className="px-5 py-4 text-sm text-gray-600">
                            {formatDate(
                              session.endDate
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                session.status ===
                                "Active"
                                  ? "bg-green-50 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {session.status ===
                              "Active" ? (
                                <CheckCircle2
                                  size={13}
                                />
                              ) : (
                                <CircleOff
                                  size={13}
                                />
                              )}

                              {session.status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            {session.isCurrent ? (
                              <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                Current
                              </span>
                            ) : (
                              <span className="text-sm text-gray-400">
                                —
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openEditModal(
                                    session
                                  )
                                }
                                disabled={!sessionId}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                                title="Edit session"
                              >
                                <Edit size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleDelete(
                                    session
                                  )
                                }
                                disabled={
                                  !sessionId ||
                                  deleting ===
                                    sessionId
                                }
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                title="Delete session"
                              >
                                {deleting ===
                                sessionId ? (
                                  <Loader2
                                    size={16}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Trash2
                                    size={16}
                                  />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingSession
                    ? "Edit Academic Session"
                    : "Add Academic Session"}
                </h2>

                <p className="mt-0.5 text-sm text-gray-500">
                  {editingSession
                    ? "Update the academic session details."
                    : "Create a new academic session."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 p-6"
            >
              {/* Session Name */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Academic Session
                </label>

                <input
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    handleChange(
                      "name",
                      event.target.value
                    )
                  }
                  placeholder="e.g. 2026/2027"
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Start Date
                  </label>

                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(event) =>
                      handleChange(
                        "startDate",
                        event.target.value
                      )
                    }
                    disabled={saving}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    End Date
                  </label>

                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(event) =>
                      handleChange(
                        "endDate",
                        event.target.value
                      )
                    }
                    disabled={saving}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Status
                </label>

                <select
                  value={form.status}
                  onChange={(event) =>
                    handleChange(
                      "status",
                      event.target.value as
                        | "Active"
                        | "Inactive"
                    )
                  }
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50"
                >
                  <option value="Active">
                    Active
                  </option>

                  <option value="Inactive">
                    Inactive
                  </option>
                </select>
              </div>

              {/* Current Session */}
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <input
                  type="checkbox"
                  checked={form.isCurrent}
                  onChange={(event) =>
                    handleChange(
                      "isCurrent",
                      event.target.checked
                    )
                  }
                  disabled={saving}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed"
                />

                <span>
                  <span className="block text-sm font-semibold text-gray-800">
                    Set as current academic
                    session
                  </span>

                  <span className="mt-0.5 block text-xs text-gray-500">
                    This will be used as the
                    current session throughout
                    the school management system.
                  </span>
                </span>
              </label>

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-w-[130px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {editingSession
                    ? "Update Session"
                    : "Create Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Format date for display.
 */
function formatDate(
  value: string
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
