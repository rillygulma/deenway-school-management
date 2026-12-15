
"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  ReceiptText,
  RefreshCw,
  UserRound,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

type Person = {
  _id?: string;
  id?: string;
  fullName?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  admissionNo?: string;
  guardianName?: string;
  guardianPhone?: string;
};

type NamedRecord = {
  _id?: string;
  id?: string;
  name?: string;
  className?: string;
  section?: string;
};

type InvoiceItem = {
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
  createdAt?: string;
  notes?: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  data?: Invoice | Record<string, unknown>;
};

type PaymentMethod =
  | "Cash"
  | "POS"
  | "Bank Transfer"
  | "Online Payment";

const PAYMENT_METHODS: PaymentMethod[] = [
  "Cash",
  "POS",
  "Bank Transfer",
  "Online Payment",
];

function money(value: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function personName(person?: string | Person | null): string {
  if (!person || typeof person === "string") {
    return "Student details unavailable";
  }

  return (
    person.fullName ||
    [person.firstName, person.middleName, person.lastName]
      .filter(Boolean)
      .join(" ") ||
    "Student details unavailable"
  );
}

function recordName(
  record?: string | NamedRecord | null,
  kind: "class" | "session" = "session",
): string {
  if (!record) return "Not specified";

  if (typeof record === "string") {
    return /^[a-f\d]{24}$/i.test(record)
      ? "Details unavailable"
      : record;
  }

  if (kind === "class") {
    const name = record.name?.trim() || record.className?.trim() || "";
    const section = record.section?.trim();

    if (!name) return "Class unavailable";
    if (!section) return name;

    return name.toLowerCase().endsWith(` ${section}`.toLowerCase())
      ? name
      : `${name} ${section}`;
  }

  return record.name?.trim() || "Session unavailable";
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function NewPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get("invoice")?.trim() || "";

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("Cash");
  const [transactionReference, setTransactionReference] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toLocaleDateString("en-CA"),
  );
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const fetchInvoice = useCallback(async () => {
    if (!invoiceId) {
      throw new Error("No invoice ID was provided in the URL.");
    }

    const response = await fetch(
      `/api/account-officer/invoices/${encodeURIComponent(invoiceId)}`,
      { cache: "no-store" },
    );

    const payload = (await response.json().catch(() => ({}))) as ApiResponse;

    if (!response.ok || payload.success !== true || !payload.data) {
      throw new Error(payload.message || "Unable to load invoice details.");
    }

    return payload.data as Invoice;
  }, [invoiceId]);

  useEffect(() => {
    let active = true;

    fetchInvoice()
      .then((data) => {
        if (!active) return;

        setInvoice(data);
        setErrorMessage("");

        const balance = Number(
          data.balance ??
            Math.max(
              0,
              Number(data.totalAmount ?? 0) - Number(data.amountPaid ?? 0),
            ),
        );
        setAmount(balance > 0 ? String(balance) : "");
      })
      .catch((error: unknown) => {
        if (!active) return;

        setErrorMessage(getErrorMessage(error));
        setInvoice(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchInvoice]);

  const student =
    invoice?.student && typeof invoice.student !== "string"
      ? invoice.student
      : null;

  const total = Number(invoice?.totalAmount ?? 0);
  const amountPaid = Number(invoice?.amountPaid ?? 0);
  const balance = Number(
    invoice?.balance ?? Math.max(0, total - amountPaid),
  );

  const cancelled = invoice?.status === "Cancelled";
  const fullyPaid =
    !cancelled && (invoice?.status === "Paid" || balance <= 0);

  const paymentAmount = Number(amount);
  const validAmount =
    Number.isFinite(paymentAmount) &&
    paymentAmount > 0 &&
    paymentAmount <= balance;

  const canSubmit =
    Boolean(invoice) &&
    !loading &&
    !submitting &&
    !cancelled &&
    !fullyPaid &&
    validAmount &&
    Boolean(paymentDate);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!invoice) {
      toast.error("Invoice details are unavailable.");
      return;
    }

    if (cancelled || fullyPaid) {
      toast.error("This invoice cannot receive another payment.");
      return;
    }

    if (!validAmount) {
      toast.error(
        `Enter an amount greater than zero and not exceeding ${money(balance)}.`,
      );
      return;
    }

    if (!paymentDate) {
      toast.error("Select the payment date.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/account-officer/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          invoice: invoice._id,
          student:
            typeof invoice.student === "string"
              ? invoice.student
              : invoice.student?._id || invoice.student?.id,
          academicSession:
            typeof invoice.academicSession === "string"
              ? invoice.academicSession
              : invoice.academicSession?._id ||
                invoice.academicSession?.id,
          amount: paymentAmount,
          paymentMethod,
          paymentDate: new Date(`${paymentDate}T12:00:00`).toISOString(),
          transactionReference: transactionReference.trim(),
          description: description.trim(),
          notes: notes.trim(),
        }),
      });

      const payload = (await response
        .json()
        .catch(() => ({}))) as ApiResponse;

      if (!response.ok || payload.success !== true) {
        throw new Error(payload.message || "Unable to record payment.");
      }

      toast.success("Payment recorded successfully. Receipt generated.");

      // The payment API should return the created payment/receipt IDs
      // if you want to navigate directly to their detail pages.
      router.push("/account-officer-dashboard/payments");
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f8f6] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
          <Loader2 className="animate-spin text-[#145337]" size={24} />
          <span className="text-sm font-semibold text-slate-600">
            Loading invoice and student details...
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
            {errorMessage || "The requested invoice could not be found."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                void loadInvoice();
              }}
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

  return (
    <main className="min-h-screen bg-[#f5f8f6] text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-7">
          <Link
            href={`/account-officer-dashboard/invoices/${encodeURIComponent(invoice._id)}`}
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#145337] hover:text-emerald-800"
          >
            <ArrowLeft size={16} />
            Back to invoice
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Record payment
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Record a school fee payment and update the invoice balance.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">
              <ReceiptText size={18} className="text-[#145337]" />
              {invoice.invoiceNumber || invoice._id}
            </div>
          </div>
        </header>

        {(cancelled || fullyPaid) && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
            <AlertCircle className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-bold">
                {cancelled ? "Invoice cancelled" : "Invoice already paid"}
              </p>
              <p className="mt-1 text-sm">
                {cancelled
                  ? "Payments cannot be recorded against a cancelled invoice."
                  : "This invoice has no outstanding balance."}
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-[#145337]">
                  <UserRound size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Student and invoice
                  </h2>
                  <p className="text-sm text-slate-500">
                    Confirm the invoice before recording a payment.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Student name
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {personName(invoice.student)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Admission number
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {student?.admissionNo || "Not available"}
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
                    Academic session
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {recordName(invoice.academicSession)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Term
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {invoice.term || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Invoice status
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {invoice.status || "Unpaid"}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <Wallet size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Payment information
                  </h2>
                  <p className="text-sm text-slate-500">
                    Enter the actual amount and payment details.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="amount"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Amount received (₦) *
                  </label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    max={balance}
                    step="0.01"
                    required
                    disabled={cancelled || fullyPaid || submitting}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter amount received"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#145337] focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-100"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Maximum amount: {money(balance)}. You can record a partial
                    payment.
                  </p>
                  {amount !== "" && !validAmount && (
                    <p className="mt-2 text-xs font-semibold text-rose-600">
                      Amount must be greater than zero and cannot exceed the
                      outstanding balance.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="paymentMethod"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Payment method *
                  </label>
                  <select
                    id="paymentMethod"
                    name="paymentMethod"
                    required
                    value={paymentMethod}
                    disabled={submitting}
                    onChange={(event) =>
                      setPaymentMethod(event.target.value as PaymentMethod)
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#145337] focus:ring-2 focus:ring-emerald-100"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="paymentDate"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Payment date *
                  </label>
                  <input
                    id="paymentDate"
                    name="paymentDate"
                    type="date"
                    required
                    max={new Date().toLocaleDateString("en-CA")}
                    value={paymentDate}
                    disabled={submitting}
                    onChange={(event) => setPaymentDate(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#145337] focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="transactionReference"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Transaction reference
                  </label>
                  <input
                    id="transactionReference"
                    name="transactionReference"
                    type="text"
                    maxLength={150}
                    value={transactionReference}
                    disabled={submitting}
                    onChange={(event) =>
                      setTransactionReference(event.target.value)
                    }
                    placeholder="Bank transfer or POS reference (optional)"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#145337] focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Payment description
                  </label>
                  <input
                    id="description"
                    name="description"
                    type="text"
                    maxLength={250}
                    value={description}
                    disabled={submitting}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="e.g. First instalment for school fees"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#145337] focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="notes"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Additional notes
                  </label>
                  <textarea
                    id="notes"
                    name="notes"
                    rows={3}
                    maxLength={1000}
                    value={notes}
                    disabled={submitting}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Optional payment notes"
                    className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#145337] focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Link
                href={`/account-officer-dashboard/invoices/${encodeURIComponent(invoice._id)}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#145337] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f422b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Recording payment...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    Confirm and record payment
                  </>
                )}
              </button>
            </div>
          </form>

          <aside className="space-y-5">
            <section className="rounded-2xl bg-[#145337] p-5 text-white shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-emerald-100">
                <Wallet size={20} />
                <h2 className="font-bold">Payment summary</h2>
              </div>

              <p className="mt-6 text-sm text-emerald-100">
                Total invoice amount
              </p>
              <p className="mt-1 text-3xl font-extrabold">{money(total)}</p>

              <div className="my-5 border-t border-white/15" />

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-emerald-100">Previously paid</span>
                <span className="font-semibold">{money(amountPaid)}</span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-emerald-100">Current payment</span>
                <span className="font-semibold">
                  {money(validAmount ? paymentAmount : 0)}
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-sm text-emerald-100">
                  Balance after this payment
                </p>
                <p className="mt-1 text-2xl font-extrabold">
                  {money(
                    Math.max(
                      0,
                      balance - (validAmount ? paymentAmount : 0),
                    ),
                  )}
                </p>
              </div>

              <div className="mt-5 flex items-start gap-2 text-sm text-emerald-100">
                {fullyPaid ? (
                  <CheckCircle2 className="shrink-0" size={18} />
                ) : (
                  <Clock3 className="shrink-0" size={18} />
                )}
                <span>
                  {fullyPaid
                    ? "This invoice is fully paid."
                    : validAmount && paymentAmount === balance
                      ? "This payment will settle the outstanding balance."
                      : "This payment will reduce the outstanding balance."}
                </span>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <FileText size={19} className="text-[#145337]" />
                <h3 className="font-bold text-slate-900">Before submitting</h3>
              </div>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                <li>• Confirm the correct student and invoice.</li>
                <li>• Verify the amount actually received.</li>
                <li>• Select the correct payment method.</li>
                <li>
                  • The server should update the invoice balance and generate a
                  receipt after a successful transaction.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
