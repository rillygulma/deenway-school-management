"use client";

import {
  BookOpen,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import toast from "react-hot-toast";

type SubjectCategory =
  | "Core"
  | "Elective"
  | "Religious"
  | "Other";

type SubjectStatus = "Active" | "Inactive";

type Subject = {
  id: string;
  name: string;
  code: string;
  description: string;
  category: SubjectCategory;
  status: SubjectStatus;
  createdAt?: string;
  updatedAt?: string;
};

type FormData = {
  name: string;
  code: string;
  description: string;
  category: SubjectCategory;
  status: SubjectStatus;
};

type SubjectsResponse = {
  success?: boolean;
  data?: Subject[];
  message?: string;
};

type SubjectResponse = {
  success?: boolean;
  data?: Subject;
  message?: string;
};

type DeleteResponse = {
  success?: boolean;
  message?: string;
};

const initialForm: FormData = {
  name: "",
  code: "",
  description: "",
  category: "Core",
  status: "Active",
};

const categories = [
  "Core",
  "Elective",
  "Religious",
  "Other",
] as const satisfies readonly SubjectCategory[];

const statuses = [
  "Active",
  "Inactive",
] as const satisfies readonly SubjectStatus[];

function isSubjectCategory(
  value: string,
): value is SubjectCategory {
  return categories.includes(
    value as SubjectCategory,
  );
}

function isSubjectStatus(
  value: string,
): value is SubjectStatus {
  return statuses.includes(
    value as SubjectStatus,
  );
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(
    null,
  );

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(
    null,
  );
  const [form, setForm] = useState<FormData>(initialForm);

  const [deleteSubject, setDeleteSubject] =
    useState<Subject | null>(null);

  const fetchSubjects = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (
        categoryFilter &&
        isSubjectCategory(categoryFilter)
      ) {
        params.set("category", categoryFilter);
      }

      if (
        statusFilter &&
        isSubjectStatus(statusFilter)
      ) {
        params.set("status", statusFilter);
      }

      const query = params.toString();

      const response = await fetch(
        query
          ? `/api/subjects?${query}`
          : "/api/subjects",
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result =
        (await response.json()) as SubjectsResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to fetch subjects.",
        );
      }

      setSubjects(result.data ?? []);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load subjects.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    search,
    categoryFilter,
    statusFilter,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchSubjects();
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [fetchSubjects]);

  const openAdd = () => {
    setEditing(null);
    setForm(initialForm);
    setShowModal(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);

    setForm({
      name: subject.name,
      code: subject.code,
      description: subject.description ?? "",
      category: subject.category,
      status: subject.status,
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    setEditing(null);
    setForm(initialForm);
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    const name = form.name.trim();
    const code = form.code.trim().toUpperCase();

    if (!name) {
      toast.error("Subject name is required.");
      return;
    }

    if (!code) {
      toast.error("Subject code is required.");
      return;
    }

    try {
      setSaving(true);

      const payload: FormData = {
        name,
        code,
        description: form.description.trim(),
        category: form.category,
        status: form.status,
      };

      const url = editing
        ? `/api/subjects/${editing.id}`
        : "/api/subjects";

      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result =
        (await response.json()) as SubjectResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Unable to save subject.",
        );
      }

      toast.success(
        editing
          ? "Subject updated successfully."
          : "Subject created successfully.",
      );

      setShowModal(false);
      setEditing(null);
      setForm(initialForm);

      await fetchSubjects();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save subject.",
      );
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (subject: Subject) => {
    if (deletingId) {
      return;
    }

    setDeleteSubject(subject);
  };

  const cancelDelete = () => {
    if (deletingId) {
      return;
    }

    setDeleteSubject(null);
  };

  const handleDelete = async () => {
    if (!deleteSubject || deletingId) {
      return;
    }

    const subject = deleteSubject;

    try {
      setDeletingId(subject.id);

      const response = await fetch(
        `/api/subjects/${subject.id}`,
        {
          method: "DELETE",
        },
      );

      const result =
        (await response.json()) as DeleteResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Unable to delete subject.",
        );
      }

      toast.success(
        "Subject deleted successfully.",
      );

      setDeleteSubject(null);

      await fetchSubjects();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete subject.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("");
    setStatusFilter("");
  };

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(categoryFilter) ||
    Boolean(statusFilter);

  return (
    <main className="min-h-screen bg-[#f7f9f8] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-gray-500">
              Academic Management / Subjects
            </p>

            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
              Subjects
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage subjects offered across the
              school.
            </p>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#145337]"
          >
            <Plus size={18} />
            Add Subject
          </button>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
            {/* Search */}
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search by subject name, code or description..."
                className="h-11 w-full rounded-xl border border-gray-200 pl-10 pr-4 text-sm outline-none transition focus:border-[#1b5e3f]"
              />
            </div>

            {/* Category */}
            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
              className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#1b5e3f]"
            >
              <option value="">
                All Categories
              </option>

              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                >
                  {category}
                </option>
              ))}
            </select>

            {/* Status */}
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#1b5e3f]"
            >
              <option value="">
                All Statuses
              </option>

              {statuses.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              ))}
            </select>

            {/* Clear */}
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                <X size={16} />
                Clear
              </button>
            ) : (
              <div className="hidden md:block" />
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px]">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Subject
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Code
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Category
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Status
                  </th>

                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-14 text-center"
                    >
                      <Loader2
                        size={28}
                        className="mx-auto animate-spin text-[#1b5e3f]"
                      />

                      <p className="mt-3 text-sm text-gray-500">
                        Loading subjects...
                      </p>
                    </td>
                  </tr>
                ) : subjects.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-16 text-center"
                    >
                      <BookOpen className="mx-auto h-10 w-10 text-gray-300" />

                      <p className="mt-3 font-semibold text-gray-700">
                        No subjects found
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Try changing your search or
                        filters.
                      </p>

                      {hasFilters && (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-4 text-sm font-semibold text-[#1b5e3f] hover:underline"
                        >
                          Clear filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  subjects.map((subject) => (
                    <tr
                      key={subject.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900">
                          {subject.name}
                        </p>

                        {subject.description && (
                          <p className="mt-1 max-w-md truncate text-xs text-gray-500">
                            {subject.description}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700">
                          {subject.code}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-700">
                          {subject.category}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            subject.status === "Active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {subject.status}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openEdit(subject)
                            }
                            disabled={
                              deletingId ===
                              subject.id
                            }
                            title="Edit subject"
                            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#1b5e3f] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Edit3 size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              requestDelete(subject)
                            }
                            disabled={
                              deletingId ===
                              subject.id
                            }
                            title="Delete subject"
                            className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId ===
                            subject.id ? (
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
                )}
              </tbody>
            </table>
          </div>

          {!loading && subjects.length > 0 && (
            <div className="border-t border-gray-100 px-6 py-3">
              <p className="text-xs text-gray-500">
                Showing{" "}
                <span className="font-semibold text-gray-700">
                  {subjects.length}
                </span>{" "}
                subject
                {subjects.length !== 1
                  ? "s"
                  : ""}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <div>
                <h2 className="font-bold text-gray-900">
                  {editing
                    ? "Edit Subject"
                    : "Add Subject"}
                </h2>

                <p className="text-xs text-gray-500">
                  Enter subject information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5 p-5"
            >
              {/* Name + Code */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Subject Name"
                  value={form.name}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      name: value,
                    }))
                  }
                  required
                />

                <Field
                  label="Subject Code"
                  value={form.code}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      code: value.toUpperCase(),
                    }))
                  }
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>

                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description:
                        event.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Enter a short description..."
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#1b5e3f]"
                />
              </div>

              {/* Category + Status */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Select<SubjectCategory>
                  label="Category"
                  value={form.category}
                  options={categories}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      category: value,
                    }))
                  }
                />

                <Select<SubjectStatus>
                  label="Status"
                  value={form.status}
                  options={statuses}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      status: value,
                    }))
                  }
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1b5e3f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#145337] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving && (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {editing
                    ? "Update Subject"
                    : "Add Subject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteSubject && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="font-bold text-gray-900">
                  Delete Subject
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  This action cannot be undone.
                </p>
              </div>

              <button
                type="button"
                onClick={cancelDelete}
                disabled={Boolean(deletingId)}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-5">
              <p className="text-sm leading-6 text-gray-600">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-gray-900">
                  &quot;{deleteSubject.name}&quot;
                </span>
                ?
              </p>

              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelDelete}
                  disabled={Boolean(deletingId)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void handleDelete()
                  }
                  disabled={Boolean(deletingId)}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {deletingId && (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  Delete Subject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-gray-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <input
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        required={required}
        className="h-11 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none transition focus:border-[#1b5e3f]"
      />
    </div>
  );
}

function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-gray-700">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) => {
          const selectedValue = event.target.value;

          if (options.includes(selectedValue as T)) {
            onChange(selectedValue as T);
          }
        }}
        className="h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm outline-none transition focus:border-[#1b5e3f]"
      >
        {options.map((option) => (
          <option
            key={option}
            value={option}
          >
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
