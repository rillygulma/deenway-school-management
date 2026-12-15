"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  FilePlus2,
  Loader2,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

type Student = {
  id?: string;
  _id?: string;
  fullName?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  admissionNo?: string;
  academicSession?: string | { _id?: string; name?: string };
  className?: string | { _id?: string; name?: string; className?: string };
  status?: string;
};
type Session = {
  id?: string;
  _id?: string;
  name: string;
  isCurrent?: boolean;
  status?: string;
};
type FeeItem = { description: string; quantity: string; unitPrice: string };
type ApiPayload = {
  success?: boolean;
  message?: string;
  data?: unknown;
  students?: unknown;
  sessions?: unknown;
  results?: unknown;
};

const TERMS = ["First Term", "Second Term", "Third Term"] as const;
const idOf = (value: string | { id?: string; _id?: string } | undefined) =>
  typeof value === "string" ? value : value?.id || value?._id || "";
const nameOf = (student: Student) =>
  student.fullName ||
  [student.firstName, student.middleName, student.lastName]
    .filter(Boolean)
    .join(" ") ||
  "Unnamed student";
const classOf = (student: Student) =>
  typeof student.className === "string"
    ? student.className
    : student.className?.name || student.className?.className || "";
const money = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
async function json(response: Response): Promise<ApiPayload> {
  return response.json().catch(() => ({})) as Promise<ApiPayload>;
}
function arrayFrom<T>(payload: ApiPayload): T[] {
  if (Array.isArray(payload.data)) return payload.data as T[];
  if (Array.isArray(payload.students)) return payload.students as T[];
  if (Array.isArray(payload.sessions)) return payload.sessions as T[];
  if (Array.isArray(payload.results)) return payload.results as T[];
  if (payload.data && typeof payload.data === "object") {
    const data = payload.data as Record<string, unknown>;
    for (const key of ["items", "students", "sessions", "results"]) {
      if (Array.isArray(data[key])) return data[key] as T[];
    }
  }
  return [];
}
const blankItem = (): FeeItem => ({
  description: "",
  quantity: "1",
  unitPrice: "",
});

export default function NewInvoicePage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentListOpen, setStudentListOpen] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [items, setItems] = useState<FeeItem[]>([blankItem()]);
  const [form, setForm] = useState({
    academicSession: "",
    term: "First Term" as (typeof TERMS)[number],
    dueDate: "",
    discount: "0",
    notes: "",
  });

  useEffect(() => {
    let cancelled = false;
    async function loadStudents() {
      setLoadingStudents(true);
      try {
        const response = await fetch("/api/students?limit=100&status=Active", {
          cache: "no-store",
        });
        let payload = await json(response);
        if (!response.ok || payload.success === false)
          throw new Error(payload.message || "Unable to load students.");
        let list = arrayFrom<Student>(payload);
        if (list.length === 0) {
          const fallback = await fetch("/api/students?limit=100", {
            cache: "no-store",
          });
          payload = await json(fallback);
          if (fallback.ok && payload.success !== false)
            list = arrayFrom<Student>(payload);
        }
        if (!cancelled)
          setStudents(
            list.filter((student) => idOf(student.id || student._id)),
          );
      } catch (error) {
        if (!cancelled)
          toast.error(
            error instanceof Error ? error.message : "Unable to load students.",
          );
      } finally {
        if (!cancelled) setLoadingStudents(false);
      }
    }
    void loadStudents();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSessions() {
      setLoadingSessions(true);
      try {
        const response = await fetch("/api/academic-sessions", {
          cache: "no-store",
        });
        const payload = await json(response);
        if (!response.ok || payload.success === false)
          throw new Error(
            payload.message || "Unable to load academic sessions.",
          );
        const list = arrayFrom<Session>(payload).filter((session) =>
          idOf(session.id || session._id),
        );
        list.sort(
          (a, b) =>
            Number(Boolean(b.isCurrent)) - Number(Boolean(a.isCurrent)) ||
            b.name.localeCompare(a.name),
        );
        if (!cancelled) {
          setSessions(list);
          const current = list.find((session) => session.isCurrent) || list[0];
          if (current)
            setForm((old) => ({
              ...old,
              academicSession: idOf(current.id || current._id),
            }));
        }
      } catch (error) {
        if (!cancelled)
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load academic sessions.",
          );
      } finally {
        if (!cancelled) setLoadingSessions(false);
      }
    }
    void loadSessions();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students
      .filter((student) => {
        if (student.status && student.status.toLowerCase() !== "active")
          return false;
        const words = query.split(/\s+/).filter(Boolean);
        const text =
          `${nameOf(student)} ${student.admissionNo || ""} ${classOf(student)}`.toLowerCase();
        return words.every((word) => text.includes(word));
      })
      .slice(0, 10);
  }, [students, search]);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          Math.max(0, Number(item.quantity) || 0) *
            Math.max(0, Number(item.unitPrice) || 0),
        0,
      ),
    [items],
  );
  const discount = Math.max(0, Number(form.discount) || 0);
  const total = Math.max(0, subtotal - discount);

  function updateItem(index: number, field: keyof FeeItem, value: string) {
    setItems((old) =>
      old.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const studentId = selectedStudent
      ? idOf(selectedStudent.id || selectedStudent._id)
      : "";
    if (!studentId) return toast.error("Please select a student.");
    if (!form.academicSession)
      return toast.error("Please select an academic session.");
    const cleanItems = items.map((item) => ({
      description: item.description.trim(),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    }));
    if (
      cleanItems.some(
        (item) =>
          !item.description ||
          !Number.isFinite(item.quantity) ||
          item.quantity <= 0 ||
          !Number.isFinite(item.unitPrice) ||
          item.unitPrice < 0,
      )
    ) {
      return toast.error(
        "Complete every fee item with a description, positive quantity, and valid unit price.",
      );
    }
    if (discount > subtotal)
      return toast.error("Discount cannot exceed the subtotal.");
    setSubmitting(true);
    try {
      const response = await fetch("/api/account-officer/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student: studentId,
          academicSession: form.academicSession,
          class:
            selectedStudent &&
            selectedStudent.className &&
            typeof selectedStudent.className === "object"
              ? idOf(selectedStudent.className)
              : undefined,
          term: form.term,
          items: cleanItems.map((item) => ({
            ...item,
            amount: item.quantity * item.unitPrice,
          })),
          subtotal,
          discount,
          totalAmount: total,
          amountPaid: 0,
          balance: total,
          dueDate: form.dueDate || undefined,
          status: "Unpaid",
          notes: form.notes.trim() || undefined,
        }),
      });
      const payload = await json(response);
      if (!response.ok || payload.success === false)
        throw new Error(payload.message || "Unable to create invoice.");
      toast.success("Invoice created successfully.");
      const data =
        payload.data && typeof payload.data === "object"
          ? (payload.data as Record<string, unknown>)
          : {};
      const invoiceId =
        typeof data._id === "string"
          ? data._id
          : typeof data.id === "string"
            ? data.id
            : "";
      window.location.href = invoiceId
        ? `/account-officer-dashboard/invoices/${invoiceId}`
        : "/account-officer-dashboard/invoices";
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to create invoice.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f8f6] text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/account-officer-dashboard"
              className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#145337] hover:text-emerald-800"
            >
              <ArrowLeft size={16} /> Back to dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-100 p-3 text-[#145337]">
                <FilePlus2 size={25} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Create New Invoice
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Prepare a school-fee invoice for a student.
                </p>
              </div>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-sm font-semibold text-[#145337] shadow-sm">
            <ShieldCheck size={17} /> Finance workspace
          </div>
        </header>

        <form
          onSubmit={handleSubmit}
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-[#145337]">
                  <UserRound size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">Student details</h2>
                  <p className="text-sm text-slate-500">
                    Search by student name or admission number.
                  </p>
                </div>
              </div>
              <label
                htmlFor="student-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Student <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="student-search"
                  value={search}
                  autoComplete="off"
                  onFocus={() => setStudentListOpen(true)}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSelectedStudent(null);
                    setStudentListOpen(true);
                  }}
                  placeholder="Start typing a student name..."
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                />
                {studentListOpen && (
                  <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                    {loadingStudents ? (
                      <div className="flex items-center gap-2 px-3 py-4 text-sm text-slate-500">
                        <Loader2 size={16} className="animate-spin" /> Loading
                        students…
                      </div>
                    ) : visibleStudents.length ? (
                      visibleStudents.map((student) => (
                        <button
                          key={idOf(student.id || student._id)}
                          type="button"
                          onClick={() => {
                            setSelectedStudent(student);
                            setSearch(
                              `${nameOf(student)}${student.admissionNo ? ` — ${student.admissionNo}` : ""}`,
                            );
                            setStudentListOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left hover:bg-emerald-50"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-800">
                              {nameOf(student)}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {student.admissionNo || "No admission number"}
                              {classOf(student) ? ` · ${classOf(student)}` : ""}
                            </span>
                          </span>
                          <span className="text-xs font-bold text-emerald-700">
                            Select
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-4 text-sm text-slate-500">
                        No matching active students found.
                      </p>
                    )}
                  </div>
                )}
              </div>
              {studentListOpen && (
                <button
                  type="button"
                  onClick={() => setStudentListOpen(false)}
                  className="mt-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Close student list
                </button>
              )}
              {selectedStudent && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-[#145337]">
                    {nameOf(selectedStudent)
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {nameOf(selectedStudent)}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Admission No:{" "}
                      {selectedStudent.admissionNo || "Not available"}
                      {classOf(selectedStudent)
                        ? ` · ${classOf(selectedStudent)}`
                        : ""}
                    </p>
                  </div>
                  <CheckCircle2
                    size={20}
                    className="shrink-0 text-emerald-700"
                  />
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <ReceiptText size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Invoice information
                  </h2>
                  <p className="text-sm text-slate-500">
                    Choose the academic session, term, and due date.
                  </p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="session"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Academic session *
                  </label>
                  <div className="relative">
                    <select
                      id="session"
                      required
                      value={form.academicSession}
                      disabled={loadingSessions || !sessions.length}
                      onChange={(event) =>
                        setForm((old) => ({
                          ...old,
                          academicSession: event.target.value,
                        }))
                      }
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-3 pr-9 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10 disabled:bg-slate-50"
                    >
                      <option value="">
                        {loadingSessions
                          ? "Loading sessions..."
                          : "Select academic session"}
                      </option>
                      {sessions.map((session) => (
                        <option
                          key={idOf(session.id || session._id)}
                          value={idOf(session.id || session._id)}
                        >
                          {session.name}
                          {session.isCurrent ? " (Current)" : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                  {!loadingSessions && !sessions.length && (
                    <p className="mt-2 text-xs text-rose-600">
                      No academic sessions found. Create one first.
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="term"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Term *
                  </label>
                  <div className="relative">
                    <select
                      id="term"
                      required
                      value={form.term}
                      onChange={(event) =>
                        setForm((old) => ({
                          ...old,
                          term: event.target.value as (typeof TERMS)[number],
                        }))
                      }
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-3 pr-9 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                    >
                      {TERMS.map((term) => (
                        <option key={term}>{term}</option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="due-date"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Payment due date
                  </label>
                  <input
                    id="due-date"
                    type="date"
                    value={form.dueDate}
                    onChange={(event) =>
                      setForm((old) => ({
                        ...old,
                        dueDate: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10 sm:max-w-sm"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-slate-900">Fee items</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Add tuition, books, uniforms, or other school charges.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setItems((old) => [...old, blankItem()])}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-bold text-[#145337] hover:bg-emerald-50"
                >
                  <Plus size={16} /> Add item
                </button>
              </div>
              <div className="space-y-4">
                {items.map((item, index) => {
                  const lineTotal =
                    Math.max(0, Number(item.quantity) || 0) *
                    Math.max(0, Number(item.unitPrice) || 0);
                  return (
                    <div
                      key={`fee-${index}`}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-700">
                          Item {index + 1}
                        </p>
                        <button
                          type="button"
                          disabled={items.length === 1}
                          onClick={() =>
                            setItems((old) => old.filter((_, i) => i !== index))
                          }
                          aria-label={`Remove item ${index + 1}`}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_100px_150px]">
                        <div>
                          <label
                            htmlFor={`description-${index}`}
                            className="mb-1.5 block text-xs font-semibold text-slate-600"
                          >
                            Description
                          </label>
                          <input
                            id={`description-${index}`}
                            required
                            value={item.description}
                            onChange={(event) =>
                              updateItem(
                                index,
                                "description",
                                event.target.value,
                              )
                            }
                            placeholder="e.g. Tuition fee"
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`quantity-${index}`}
                            className="mb-1.5 block text-xs font-semibold text-slate-600"
                          >
                            Quantity
                          </label>
                          <input
                            id={`quantity-${index}`}
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={item.quantity}
                            onChange={(event) =>
                              updateItem(index, "quantity", event.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`price-${index}`}
                            className="mb-1.5 block text-xs font-semibold text-slate-600"
                          >
                            Unit price (₦)
                          </label>
                          <input
                            id={`price-${index}`}
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={item.unitPrice}
                            onChange={(event) =>
                              updateItem(index, "unitPrice", event.target.value)
                            }
                            placeholder="0.00"
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end text-sm">
                        <span className="text-slate-500">
                          Line total:&nbsp;
                        </span>
                        <span className="font-bold text-slate-900">
                          {money(lineTotal)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5">
                <label
                  htmlFor="notes"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Invoice notes (optional)
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  maxLength={1000}
                  value={form.notes}
                  onChange={(event) =>
                    setForm((old) => ({ ...old, notes: event.target.value }))
                  }
                  placeholder="Additional payment instructions or notes"
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                />
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <section className="overflow-hidden rounded-2xl bg-[#145337] p-5 text-white shadow-sm">
              <div className="flex items-center gap-2 text-emerald-100">
                <Wallet size={19} />
                <span className="text-sm font-semibold">Invoice summary</span>
              </div>
              <p className="mt-5 text-sm text-emerald-100">Subtotal</p>
              <p className="mt-1 text-2xl font-extrabold">{money(subtotal)}</p>
              <div className="my-5 border-t border-white/15" />
              <label
                htmlFor="discount"
                className="mb-2 block text-sm font-semibold text-emerald-50"
              >
                Discount (₦)
              </label>
              <input
                id="discount"
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                value={form.discount}
                onChange={(event) =>
                  setForm((old) => ({ ...old, discount: event.target.value }))
                }
                className="w-full rounded-xl border border-white/20 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:ring-4 focus:ring-white/20"
              />
              <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                <span className="text-emerald-100">Discount</span>
                <span className="font-bold">− {money(discount)}</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="font-semibold text-emerald-100">
                  Total due
                </span>
                <span className="text-xl font-extrabold">{money(total)}</span>
              </div>
              <p className="mt-4 text-xs leading-5 text-emerald-100">
                The invoice starts with ₦0 paid and the full amount outstanding.
              </p>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <AlertCircle size={18} className="text-amber-600" />
                <h3 className="font-bold text-slate-900">Before creating</h3>
              </div>
              <ul className="space-y-2 text-sm leading-5 text-slate-600">
                <li>• Confirm the student and admission number.</li>
                <li>• Verify academic session and term.</li>
                <li>• Check fee items and discount.</li>
              </ul>
            </section>
            <div className="flex flex-col gap-3">
              <button
                type="submit"
                disabled={
                  submitting ||
                  loadingSessions ||
                  !selectedStudent ||
                  !form.academicSession ||
                  total <= 0
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#145337] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f422b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Creating
                    invoice…
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} /> Create invoice
                  </>
                )}
              </button>
              <Link
                href="/account-officer-dashboard/invoices"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </Link>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
