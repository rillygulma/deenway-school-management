"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  Printer,
  ReceiptText,
  RefreshCw,
  UserRound,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

type Person = {
  _id?: string;
  fullName?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  admissionNo?: string;
  guardianName?: string;
  guardianEmail?: string;
  guardianPhone?: string;
};

type NamedRecord = {
  _id?: string;
  id?: string;
  name?: string;
  className?: string;
  section?: string;
  academicSession?: string;
};

type InvoiceItem = {
  _id?: string;
  name?: string;
  description?: string;
  amount?: number;
};

type Invoice = {
  _id: string;
  invoiceNumber?: string;
  student?: string | Person | null;
  class?: string | NamedRecord | null;
  academicSession?: string | NamedRecord | null;
  term?: string;
  items?: InvoiceItem[];
  subtotal?: number;
  discount?: number;
  totalAmount?: number;
  amountPaid?: number;
  balance?: number;
  status?: string;
  dueDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  data?: Invoice;
};

function money(value: number | undefined): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? Number(value) : 0);
}

function dateText(value?: string): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function studentName(student?: string | Person | null): string {
  if (!student || typeof student === "string") {
    return "Student details unavailable";
  }

  return (
    student.fullName ||
    [
      student.firstName,
      student.middleName,
      student.lastName,
    ]
      .filter(Boolean)
      .join(" ") ||
    "Student details unavailable"
  );
}

function recordName(
  value?: string | NamedRecord | null,
  type: "class" | "session" = "session",
): string {
  if (!value) return "Not specified";

  if (typeof value === "string") {
    // IDs must be populated by the API; never display an ObjectId as a name.
    return /^[a-f\d]{24}$/i.test(value)
      ? "Details unavailable"
      : value;
  }

  if (type === "class") {
    const name = value.name?.trim() || value.className?.trim() || "";
    const section = value.section?.trim();

    if (name && section) {
      const suffix = ` ${section}`;

      return name.toLowerCase().endsWith(suffix.toLowerCase())
        ? name
        : `${name}${suffix}`;
    }

    return name || "Class unavailable";
  }

  return value.name?.trim() || "Session unavailable";
}

function statusStyle(status?: string): string {
  switch (status) {
    case "Paid":
      return "bg-emerald-100 text-emerald-800";
    case "Partially Paid":
      return "bg-amber-100 text-amber-800";
    case "Overdue":
      return "bg-rose-100 text-rose-800";
    case "Cancelled":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-blue-100 text-blue-800";
  }
}

export default function InvoiceDetailsPage() {
  const params = useParams<{ id: string }>();
  const invoiceId = params.id;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchInvoice = useCallback(async (): Promise<Invoice> => {
    const response = await fetch(
      `/api/account-officer/invoices/${encodeURIComponent(invoiceId)}`,
      { cache: "no-store" },
    );

    const payload = (await response.json().catch(() => ({}))) as ApiResponse;

    if (!response.ok || payload.success !== true || !payload.data) {
      throw new Error(payload.message || "Unable to load invoice.");
    }

    return payload.data;
  }, [invoiceId]);

  const loadInvoice = useCallback(async () => {
    try {
      const data = await fetchInvoice();
      setInvoice(data);
      setErrorMessage("");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load invoice details.";

      setErrorMessage(message);
      setInvoice(null);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [fetchInvoice]);

  const refreshInvoice = () => {
    setLoading(true);
    setErrorMessage("");
    void loadInvoice();
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await fetchInvoice();
        if (active) {
          setInvoice(data);
          setErrorMessage("");
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load invoice details.";

        if (active) {
          setErrorMessage(message);
          setInvoice(null);
          toast.error(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [fetchInvoice]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f8f6] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
          <Loader2 className="animate-spin text-[#145337]" size={24} />
          <span className="text-sm font-semibold text-slate-600">
            Loading invoice details...
          </span>
        </div>
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="min-h-screen bg-[#f5f8f6] px-4 py-16">
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-4 text-rose-600" size={42} />
          <h1 className="text-xl font-extrabold text-slate-900">
            Invoice unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {errorMessage || "This invoice could not be found."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={refreshInvoice}
              className="inline-flex items-center gap-2 rounded-xl bg-[#145337] px-4 py-3 text-sm font-bold text-white"
            >
              <RefreshCw size={16} />
              Try again
            </button>

            <Link
              href="/account-officer-dashboard/invoices"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700"
            >
              <ArrowLeft size={16} />
              All invoices
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const student = invoice.student;

  const studentRecord =
    student && typeof student !== "string" ? student : null;

  const items = invoice.items ?? [];
  const subtotal = Number(invoice.subtotal ?? 0);
  const discount = Number(invoice.discount ?? 0);
  const total = Number(invoice.totalAmount ?? 0);
  const amountPaid = Number(invoice.amountPaid ?? 0);
  const balance = Number(
    invoice.balance ?? Math.max(0, total - amountPaid),
  );

  const isCancelled = invoice.status === "Cancelled";
  const isPaid = !isCancelled && (invoice.status === "Paid" || balance <= 0);

  const isOverdue =
    !isPaid &&
    !isCancelled &&
    Boolean(invoice.dueDate) &&
    new Date(invoice.dueDate as string).getTime() <
      new Date().setHours(0, 0, 0, 0);

  const displayStatus = isCancelled
    ? "Cancelled"
    : isPaid
      ? "Paid"
      : isOverdue
        ? "Overdue"
        : amountPaid > 0
          ? "Partially Paid"
          : invoice.status || "Unpaid";

  return (
    <main className="min-h-screen bg-[#f5f8f6] text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <Link
              href="/account-officer-dashboard/invoices"
              className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#145337] hover:text-emerald-800"
            >
              <ArrowLeft size={16} />
              Back to invoices
            </Link>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Invoice details
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Review the invoice and its outstanding school fees.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Printer size={17} />
              Print invoice
            </button>

            <button
              type="button"
              onClick={refreshInvoice}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </header>

        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#145337]">
                <ReceiptText size={29} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                  Deenway Islamic School
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                  School Fee Invoice
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Invoice No:{" "}
                  <span className="font-bold text-slate-800">
                    {invoice.invoiceNumber || invoice._id}
                  </span>
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${statusStyle(displayStatus)}`}
            >
              {displayStatus}
            </span>
          </div>

          <div className="mt-7 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Academic session
              </p>
              <p className="mt-2 font-bold text-slate-800">
                {recordName(invoice.academicSession, "session")}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Term
              </p>
              <p className="mt-2 font-bold text-slate-800">
                {invoice.term || "Not specified"}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Invoice date
              </p>
              <p className="mt-2 font-bold text-slate-800">
                {dateText(invoice.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Payment due date
              </p>
              <p className="mt-2 font-bold text-slate-800">
                {dateText(invoice.dueDate)}
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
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
                    Student and class assigned to this invoice.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Full name
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {studentName(student)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Admission number
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {studentRecord?.admissionNo || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Class
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {recordName(invoice.class, "class")}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Guardian
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {studentRecord?.guardianName || "Not available"}
                  </p>
                </div>

                {studentRecord?.guardianPhone && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Guardian phone
                    </p>
                    <p className="mt-1 font-semibold text-slate-700">
                      {studentRecord.guardianPhone}
                    </p>
                  </div>
                )}

                {studentRecord?.guardianEmail && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Guardian email
                    </p>
                    <p className="mt-1 break-all font-semibold text-slate-700">
                      {studentRecord.guardianEmail}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:px-6">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <FileText size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Invoice breakdown
                  </h2>
                  <p className="text-sm text-slate-500">
                    Fees and charges for this term.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-bold">Description</th>
                      <th className="px-5 py-4 text-right font-bold">
                        Amount
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {items.length > 0 ? (
                      items.map((item, index) => (
                        <tr
                          key={item._id || `${item.name || "fee"}-${index}`}
                        >
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">
                              {item.name || "Fee item"}
                            </p>
                            {item.description && (
                              <p className="mt-1 text-xs text-slate-500">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right font-bold text-slate-900">
                            {money(item.amount)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={2}
                          className="px-5 py-8 text-center text-slate-500"
                        >
                          No fee items were found for this invoice.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {invoice.notes && (
                <div className="border-t border-slate-100 bg-slate-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Invoice notes
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {invoice.notes}
                  </p>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-5">
            <section className="rounded-2xl bg-[#145337] p-5 text-white shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-emerald-100">
                <Wallet size={20} />
                <h2 className="font-bold">Payment summary</h2>
              </div>

              <p className="mt-6 text-sm text-emerald-100">
                Total invoice amount
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {money(total)}
              </p>

              <div className="my-5 border-t border-white/15" />

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-emerald-100">Subtotal</span>
                <span className="font-semibold">{money(subtotal)}</span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-emerald-100">Discount</span>
                <span className="font-semibold">− {money(discount)}</span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-emerald-100">Amount paid</span>
                <span className="font-semibold">{money(amountPaid)}</span>
              </div>

              <div className="mt-5 rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-sm text-emerald-100">
                  Outstanding balance
                </p>
                <p className="mt-1 text-2xl font-extrabold">
                  {money(balance)}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-2 text-sm text-emerald-100">
                {isPaid ? (
                  <CheckCircle2 size={18} />
                ) : isOverdue ? (
                  <AlertCircle size={18} />
                ) : (
                  <Clock3 size={18} />
                )}

                <span>
                  {isCancelled
                    ? "This invoice has been cancelled."
                    : isPaid
                      ? "This invoice has been fully paid."
                      : isOverdue
                        ? "Payment is overdue."
                        : "Payment is still outstanding."}
                </span>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <CalendarDays size={19} className="text-[#145337]" />
                <h3 className="font-bold text-slate-900">
                  Payment information
                </h3>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Once a payment is recorded, the invoice balance and status
                should be updated automatically, and a receipt should be
                issued for the transaction.
              </p>
            </section>

            {!isPaid && !isCancelled && (
              <Link
                href={`/account-officer-dashboard/payments/new?invoice=${encodeURIComponent(invoice._id)}`}
                className="print:hidden inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#145337] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f422b]"
              >
                <Wallet size={18} />
                Record payment
              </Link>
            )}

            <Link
              href="/account-officer-dashboard/invoices"
              className="print:hidden inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft size={17} />
              Back to all invoices
            </Link>
          </aside>
        </div>

        <footer className="mt-8 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          Deenway Islamic School · School Fee Invoice ·{" "}
          {invoice.invoiceNumber || invoice._id}
        </footer>
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          .print\\:hidden {
            display: none !important;
          }

          main {
            min-height: auto !important;
            background: white !important;
          }

          main > div {
            max-width: 100% !important;
            padding: 0 !important;
          }

          section,
          header {
            break-inside: avoid;
            box-shadow: none !important;
          }

          table {
            width: 100% !important;
          }
        }
      `}</style>
    </main>
  );
}
