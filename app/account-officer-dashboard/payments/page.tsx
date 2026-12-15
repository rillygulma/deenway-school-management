"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  FileText,
  Loader2,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

type Student = {
  _id: string;
  id?: string;
  fullName?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  admissionNo?: string;
  className?: string | { name?: string; className?: string };
  status?: string;
};

type Invoice = {
  _id: string;
  invoiceNumber: string;
  student: string | { _id: string };
  academicSession: string | { _id: string; name?: string };
  term: "First Term" | "Second Term" | "Third Term";
  totalAmount: number;
  amountPaid: number;
  balance: number;
  status: "Unpaid" | "Partially Paid" | "Paid" | "Cancelled" | "Overdue";
  dueDate?: string;
};

type PaymentResult = {
  payment?: { paymentReference?: string; amount?: number };
  receipt?: { receiptNumber?: string; _id?: string };
};

const paymentMethods = [
  "Cash",
  "POS",
  "Bank Transfer",
  "Online Payment",
] as const;
type PaymentMethod = (typeof paymentMethods)[number];

function money(value: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function studentName(student: Student): string {
  return (
    student.fullName ||
    [student.firstName, student.middleName, student.lastName]
      .filter(Boolean)
      .join(" ") ||
    "Unnamed student"
  );
}

function objectId(value: string | { _id: string } | undefined): string {
  return typeof value === "string" ? value : value?._id || "";
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

export default function RecordPaymentPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentResultsOpen, setStudentResultsOpen] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({
    amount: "",
    paymentMethod: "Bank Transfer" as PaymentMethod,
    paymentDate: new Date().toISOString().slice(0, 10),
    transactionReference: "",
    description: "School fee payment",
    notes: "",
  });
  const [result, setResult] = useState<PaymentResult | null>(null);

  const selectedInvoice = useMemo(
    () => invoices.find((invoice) => invoice._id === selectedInvoiceId) || null,
    [invoices, selectedInvoiceId],
  );
  const amountNumber = Number(form.amount || 0);
  const remainingAfterPayment = selectedInvoice
    ? selectedInvoice.balance - amountNumber
    : 0;

  const loadStudents = useCallback(async (query: string) => {
    setLoadingStudents(true);
    try {
      const params = new URLSearchParams({ limit: "100", status: "Active" });
      if (query.trim()) params.set("search", query.trim());
      let response = await fetch(`/api/students?${params.toString()}`, {
        cache: "no-store",
      });
      let payload = await readJson(response);

      if (!response.ok || payload.success === false) {
        throw new Error(
          typeof payload.message === "string"
            ? payload.message
            : "Unable to search students.",
        );
      }

      const extractStudents = (body: Record<string, unknown>): unknown[] => {
        const data = body.data;
        const dataObject =
          data && typeof data === "object" && !Array.isArray(data)
            ? (data as Record<string, unknown>)
            : null;

        if (Array.isArray(data)) return data;
        if (Array.isArray(body.students)) return body.students;
        if (Array.isArray(body.results)) return body.results;
        if (Array.isArray(dataObject?.students)) return dataObject.students;
        if (Array.isArray(dataObject?.results)) return dataObject.results;
        if (Array.isArray(dataObject?.items)) return dataObject.items;
        return [];
      };

      const normalizeStudents = (items: unknown[]): Student[] =>
        items.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const record = item as Record<string, unknown>;
          const studentId =
            typeof record._id === "string"
              ? record._id
              : typeof record.id === "string"
                ? record.id
                : "";

          if (!studentId) return [];

          return [{
            ...(record as unknown as Omit<Student, "_id">),
            _id: studentId,
            id: typeof record.id === "string" ? record.id : studentId,
          }];
        });

      let normalized = normalizeStudents(extractStudents(payload));

      // The API may return `id` instead of `_id`, or may not support multi-word
      // phrase searches. Normalize IDs first, then fall back to the active list
      // when the initial search returns no usable students.
      if (query.trim() && normalized.length === 0) {
        response = await fetch("/api/students?limit=100&status=Active", {
          cache: "no-store",
        });
        payload = await readJson(response);
        if (!response.ok || payload.success === false) {
          throw new Error(
            typeof payload.message === "string"
              ? payload.message
              : "Unable to load students.",
          );
        }
        normalized = normalizeStudents(extractStudents(payload));
      }

      const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const filtered = tokens.length
        ? normalized.filter((student) => {
            const searchable = [
              student.fullName,
              student.firstName,
              student.middleName,
              student.lastName,
              student.admissionNo,
              typeof student.className === "string"
                ? student.className
                : student.className?.name,
              typeof student.className === "object"
                ? student.className?.className
                : "",
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            return tokens.every((token) => searchable.includes(token));
          })
        : normalized;

      setStudents(filtered.slice(0, 12));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to search students.",
      );
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!selectedStudent) void loadStudents(studentSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [studentSearch, selectedStudent, loadStudents]);

  useEffect(() => {
    if (!selectedStudent) {
      return;
    }
    let cancelled = false;
    async function loadInvoices() {
      setLoadingInvoices(true);
      setInvoices([]);
      setSelectedInvoiceId("");
      setResult(null);
      try {
        const params = new URLSearchParams({
          student: selectedStudent!._id,
          limit: "100",
        });
        const response = await fetch(
          `/api/account-officer/invoices?${params.toString()}`,
          { cache: "no-store" },
        );
        const payload = await readJson(response);
        if (!response.ok || payload.success === false) {
          throw new Error(
            typeof payload.message === "string"
              ? payload.message
              : "Unable to load student invoices.",
          );
        }
        const raw = Array.isArray(payload.data) ? payload.data : [];
        const available = (raw as Invoice[]).filter(
          (invoice) =>
            ["Unpaid", "Partially Paid", "Overdue"].includes(invoice.status) &&
            Number(invoice.balance) > 0,
        );
        if (!cancelled) {
          setInvoices(available);
          if (available.length === 1) setSelectedInvoiceId(available[0]._id);
        }
      } catch (error) {
        if (!cancelled)
          toast.error(
            error instanceof Error ? error.message : "Unable to load invoices.",
          );
      } finally {
        if (!cancelled) setLoadingInvoices(false);
      }
    }
    void loadInvoices();
    return () => {
      cancelled = true;
    };
  }, [selectedStudent, refreshKey]);

  function chooseStudent(student: Student) {
    setSelectedStudent(student);
    setStudentSearch(
      `${studentName(student)}${student.admissionNo ? ` — ${student.admissionNo}` : ""}`,
    );
    setStudentResultsOpen(false);
    setResult(null);
  }

  function clearStudent() {
    setSelectedStudent(null);
    setStudentSearch("");
    setInvoices([]);
    setSelectedInvoiceId("");
    setResult(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedStudent) {
      toast.error("Select a student before recording payment.");
      return;
    }
    if (!selectedInvoice) {
      toast.error("Select an outstanding invoice.");
      return;
    }
    if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }
    if (amountNumber > selectedInvoice.balance) {
      toast.error("Payment cannot exceed the invoice balance.");
      return;
    }
    const sessionId = objectId(selectedInvoice.academicSession);
    if (!sessionId) {
      toast.error(
        "The selected invoice has no valid academic session. Please correct the invoice first.",
      );
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const response = await fetch("/api/account-officer/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student: selectedStudent._id,
          invoice: selectedInvoice._id,
          academicSession: sessionId,
          amount: amountNumber,
          paymentMethod: form.paymentMethod,
          description:
            form.description.trim() || `${selectedInvoice.term} fee payment`,
          transactionReference: form.transactionReference.trim() || undefined,
          paymentDate: form.paymentDate
            ? new Date(`${form.paymentDate}T12:00:00`).toISOString()
            : undefined,
          notes: form.notes.trim() || undefined,
        }),
      });
      const payload = await readJson(response);
      if (!response.ok || payload.success !== true) {
        throw new Error(
          typeof payload.message === "string"
            ? payload.message
            : "Unable to record payment.",
        );
      }
      const data = (payload.data || {}) as PaymentResult;
      setResult(data);
      toast.success("Payment recorded and receipt issued successfully.");
      setForm((current) => ({
        ...current,
        amount: "",
        transactionReference: "",
        notes: "",
      }));
      setRefreshKey((current) => current + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to record payment.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f8f6] text-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/account-officer-dashboard"
              className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#145337] hover:text-emerald-800"
            >
              <ArrowLeft size={16} /> Back to dashboard
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Record a Payment
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Record a student fee payment and issue its receipt.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-sm font-semibold text-[#145337] shadow-sm">
            <ShieldCheck size={17} /> Finance workspace
          </div>
        </div>

        {result && (
          <section
            className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5"
            aria-live="polite"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-emerald-100 p-2 text-emerald-700">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <h2 className="font-bold text-emerald-950">
                    Payment recorded successfully
                  </h2>
                  <p className="mt-1 text-sm text-emerald-800">
                    A receipt has been generated for this transaction.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-emerald-900">
                    {result.payment?.paymentReference && (
                      <span>
                        Payment:{" "}
                        <strong>{result.payment.paymentReference}</strong>
                      </span>
                    )}
                    {result.receipt?.receiptNumber && (
                      <span>
                        Receipt: <strong>{result.receipt.receiptNumber}</strong>
                      </span>
                    )}
                    {typeof result.payment?.amount === "number" && (
                      <span>
                        Amount: <strong>{money(result.payment.amount)}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <Link
                href="/account-officer-dashboard/receipts"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#145337] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0f422b]"
              >
                View receipts <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-[#145337]">
                  <UserRound size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Student information
                  </h2>
                  <p className="text-sm text-slate-500">
                    Find the student who is making the payment.
                  </p>
                </div>
              </div>
              <label
                htmlFor="student-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Search student
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  id="student-search"
                  value={studentSearch}
                  onChange={(event) => {
                    setStudentSearch(event.target.value);
                    setSelectedStudent(null);
                    setStudentResultsOpen(true);
                  }}
                  onFocus={() => setStudentResultsOpen(true)}
                  placeholder="Enter student name or admission number"
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-11 text-sm outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                />
                {loadingStudents ? (
                  <Loader2
                    className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400"
                    size={18}
                  />
                ) : selectedStudent ? (
                  <button
                    type="button"
                    onClick={clearStudent}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-900"
                  >
                    Change
                  </button>
                ) : null}
                {studentResultsOpen &&
                  !selectedStudent &&
                  studentSearch.trim().length > 0 && (
                    <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                      {loadingStudents ? (
                        <div className="flex items-center gap-2 px-3 py-4 text-sm text-slate-500">
                          <Loader2 size={16} className="animate-spin" />{" "}
                          Searching students…
                        </div>
                      ) : students.length ? (
                        students.map((student) => (
                          <button
                            key={student._id}
                            type="button"
                            onClick={() => chooseStudent(student)}
                            className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left hover:bg-emerald-50"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-slate-800">
                                {studentName(student)}
                              </span>
                              <span className="mt-0.5 block text-xs text-slate-500">
                                {student.admissionNo || "No admission number"}{" "}
                                {student.className
                                  ? `· ${typeof student.className === "string" ? student.className : student.className.name || student.className.className || ""}`
                                  : ""}
                              </span>
                            </span>
                            <ArrowRight
                              size={16}
                              className="shrink-0 text-emerald-700"
                            />
                          </button>
                        ))
                      ) : (
                        <p className="px-3 py-4 text-sm text-slate-500">
                          No matching students found. Check that `/api/students`
                          supports listing students.
                        </p>
                      )}
                    </div>
                  )}
              </div>
              {selectedStudent && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 font-bold text-[#145337]">
                    {studentName(selectedStudent)
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {studentName(selectedStudent)}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Admission No:{" "}
                      {selectedStudent.admissionNo || "Not available"}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-700">
                    Selected
                  </span>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <FileText size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Outstanding invoice
                  </h2>
                  <p className="text-sm text-slate-500">
                    Choose the invoice this payment should settle.
                  </p>
                </div>
                {selectedStudent && (
                  <button
                    type="button"
                    onClick={() => setRefreshKey((current) => current + 1)}
                    className="ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <RefreshCw size={14} /> Refresh
                  </button>
                )}
              </div>
              {!selectedStudent ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center">
                  <FileText className="mx-auto mb-2 text-slate-300" size={28} />
                  <p className="text-sm font-semibold text-slate-600">
                    Select a student first
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Their unpaid and partially paid invoices will appear here.
                  </p>
                </div>
              ) : loadingInvoices ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 size={18} className="animate-spin" /> Loading
                  invoices…
                </div>
              ) : invoices.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className="mt-0.5 shrink-0 text-amber-700"
                      size={19}
                    />
                    <div>
                      <p className="text-sm font-bold text-amber-900">
                        No outstanding invoices found
                      </p>
                      <p className="mt-1 text-sm text-amber-800">
                        This student may have paid all invoices, or an invoice
                        needs to be created first.
                      </p>
                      <Link
                        href="/account-officer-dashboard/invoices/new"
                        className="mt-3 inline-flex text-sm font-bold text-amber-950 underline underline-offset-2"
                      >
                        Create an invoice
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {invoices.map((invoice) => (
                    <label
                      key={invoice._id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${selectedInvoiceId === invoice._id ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/10" : "border-slate-200 hover:border-emerald-300"}`}
                    >
                      <input
                        type="radio"
                        name="invoice"
                        value={invoice._id}
                        checked={selectedInvoiceId === invoice._id}
                        onChange={() => {
                          setSelectedInvoiceId(invoice._id);
                          setForm((current) => ({ ...current, amount: "" }));
                        }}
                        className="mt-1 accent-emerald-700"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {invoice.invoiceNumber}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${invoice.status === "Overdue" ? "bg-rose-100 text-rose-700" : invoice.status === "Partially Paid" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-700"}`}
                          >
                            {invoice.status}
                          </span>
                        </span>
                        <span className="mt-1 block text-sm text-slate-500">
                          {invoice.term}
                          {invoice.dueDate
                            ? ` · Due ${new Date(invoice.dueDate).toLocaleDateString("en-NG")}`
                            : ""}
                        </span>
                        <span className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          <span>
                            <span className="block text-xs text-slate-500">
                              Invoice total
                            </span>
                            <span className="mt-0.5 block text-sm font-semibold text-slate-800">
                              {money(invoice.totalAmount)}
                            </span>
                          </span>
                          <span>
                            <span className="block text-xs text-slate-500">
                              Paid so far
                            </span>
                            <span className="mt-0.5 block text-sm font-semibold text-slate-800">
                              {money(invoice.amountPaid)}
                            </span>
                          </span>
                          <span>
                            <span className="block text-xs text-slate-500">
                              Balance due
                            </span>
                            <span className="mt-0.5 block text-sm font-extrabold text-[#145337]">
                              {money(invoice.balance)}
                            </span>
                          </span>
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <Wallet size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">Payment details</h2>
                  <p className="text-sm text-slate-500">
                    Enter the amount received and transaction information.
                  </p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="amount"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Amount received (₦) <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                      ₦
                    </span>
                    <input
                      id="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      max={selectedInvoice?.balance}
                      required
                      value={form.amount}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          amount: event.target.value,
                        }))
                      }
                      placeholder="Enter amount received"
                      className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-4 text-lg font-bold outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                    />
                    <button
                      type="button"
                      disabled={!selectedInvoice}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          amount: String(selectedInvoice?.balance ?? ""),
                        }))
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 disabled:opacity-40"
                    >
                      Full balance
                    </button>
                  </div>
                  {selectedInvoice && (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Maximum receivable for this invoice:{" "}
                      {money(selectedInvoice.balance)}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="payment-method"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Payment method <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="payment-method"
                      value={form.paymentMethod}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          paymentMethod: event.target.value as PaymentMethod,
                        }))
                      }
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-3 pr-9 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                    >
                      {paymentMethods.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="payment-date"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Payment date <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="payment-date"
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.paymentDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        paymentDate: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                  />
                </div>
                <div>
                  <label
                    htmlFor="transaction-reference"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Transaction reference
                  </label>
                  <input
                    id="transaction-reference"
                    value={form.transactionReference}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        transactionReference: event.target.value,
                      }))
                    }
                    placeholder="Bank/POS reference (optional)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                  />
                </div>
                <div>
                  <label
                    htmlFor="description"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Payment description
                  </label>
                  <input
                    id="description"
                    maxLength={300}
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="e.g. Second term school fees"
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="notes"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Internal notes
                  </label>
                  <textarea
                    id="notes"
                    rows={3}
                    maxLength={1000}
                    value={form.notes}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Optional notes for the finance team"
                    className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                  />
                </div>
              </div>
            </section>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Link
                href="/account-officer-dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={
                  submitting ||
                  !selectedStudent ||
                  !selectedInvoice ||
                  !form.amount
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#145337] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f422b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Recording
                    payment…
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} /> Record payment & issue receipt
                  </>
                )}
              </button>
            </div>
          </form>

          <aside className="space-y-5">
            <section className="overflow-hidden rounded-2xl bg-[#145337] p-5 text-white shadow-sm">
              <div className="flex items-center gap-2 text-emerald-100">
                <CircleDollarSign size={19} />
                <span className="text-sm font-semibold">Payment summary</span>
              </div>
              <p className="mt-5 text-sm text-emerald-100">
                Amount being recorded
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight">
                {money(amountNumber)}
              </p>
              <div className="my-5 border-t border-white/15" />
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-emerald-100">Invoice balance</span>
                  <span className="font-bold">
                    {money(selectedInvoice?.balance ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-emerald-100">
                    Balance after payment
                  </span>
                  <span
                    className={`font-bold ${remainingAfterPayment < 0 ? "text-rose-200" : ""}`}
                  >
                    {money(Math.max(0, remainingAfterPayment))}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-emerald-100">Method</span>
                  <span className="font-bold">{form.paymentMethod}</span>
                </div>
              </div>
              {selectedInvoice && amountNumber > selectedInvoice.balance && (
                <p className="mt-4 rounded-lg bg-rose-500/20 p-3 text-xs font-semibold text-rose-100">
                  The amount is greater than the outstanding balance.
                </p>
              )}
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <ReceiptText className="text-[#145337]" size={19} />
                <h3 className="font-bold text-slate-900">What happens next?</h3>
              </div>
              <ol className="space-y-4">
                {[
                  {
                    title: "Payment is validated",
                    text: "The server checks the student, invoice, and outstanding balance.",
                  },
                  {
                    title: "Invoice is updated",
                    text: "The paid amount and remaining balance are recalculated.",
                  },
                  {
                    title: "Receipt is generated",
                    text: "A unique receipt number is created for the payment.",
                  },
                ].map((item, index) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-[#145337]">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-start gap-3">
                <Banknote size={19} className="mt-0.5 shrink-0 text-blue-700" />
                <div>
                  <p className="text-sm font-bold text-blue-950">
                    Payment handling
                  </p>
                  <p className="mt-1 text-xs leading-5 text-blue-800">
                    Only record funds that have actually been received. Verify
                    bank transfers and POS transactions before confirming a
                    payment.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
