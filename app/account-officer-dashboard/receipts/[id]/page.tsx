
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Printer,
  RefreshCw,
  School,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-hot-toast";

type Person = {
  _id?: string;
  fullName?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  admissionNo?: string;
  className?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  email?: string;
};

type Payment = {
  _id?: string;
  paymentReference?: string;
  transactionReference?: string;
  status?: string;
  paymentDate?: string;
  paymentMethod?: string;
  amount?: number;
  invoice?: Invoice | string;
};

type InvoiceItem = {
  name?: string;
  description?: string;
  amount?: number;
};

type Invoice = {
  _id?: string;
  invoiceNumber?: string;
  term?: string;
  academicSession?: string | { name?: string; session?: string };
  items?: InvoiceItem[];
  totalAmount?: number;
  amountPaid?: number;
  balance?: number;
};

type Receipt = {
  _id: string;
  receiptNumber: string;
  student: Person | string;
  payment: Payment | string;
  amount: number;
  paymentMethod: "Cash" | "POS" | "Bank Transfer" | "Online Payment";
  description?: string;
  issuedDate: string;
  issuedBy?: Person | string;
  notes?: string;
  createdAt?: string;
};

type ApiResponse = {
  success: boolean;
  message?: string;
  data?: Receipt;
};

const formatMoney = (value: number | undefined) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(value ?? 0);

const formatDate = (value?: string) => {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const getPersonName = (person?: Person | string) => {
  if (!person) return "Not available";
  if (typeof person === "string") return "Details unavailable";

  if (person.fullName?.trim()) return person.fullName;

  const name = [
    person.firstName,
    person.middleName,
    person.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  return name || "Not available";
};

const getRecordLabel = (
  value?: string | { name?: string; session?: string },
) => {
  if (!value) return "Not available";
  if (typeof value === "string") return value;
  return value.name || value.session || "Not available";
};

const isPopulatedPayment = (
  payment: Payment | string,
): payment is Payment => typeof payment !== "string";

const isPopulatedInvoice = (
  invoice: Invoice | string,
): invoice is Invoice => typeof invoice !== "string";

export default function ReceiptDetailsPage() {
  const params = useParams<{ id: string }>();
  const receiptId = params.id;

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReceipt = useCallback(async () => {
    if (!receiptId) {
      setError("Receipt ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/account-officer/receipts/${encodeURIComponent(receiptId)}`,
        { cache: "no-store" },
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || "Unable to load this receipt.");
      }

      setReceipt(result.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load this receipt.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [receiptId]);

  useEffect(() => {
    void fetchReceipt();
  }, [fetchReceipt]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-emerald-800">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span className="font-medium">Loading receipt...</span>
        </div>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-red-700">
            Unable to display receipt
          </p>
          <p className="mt-2 text-sm text-gray-600">
            {error || "The requested receipt could not be found."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void fetchReceipt()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>

            <Link
              href="/account-officer-dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const student =
    typeof receipt.student === "string" ? null : receipt.student;

  const payment = isPopulatedPayment(receipt.payment)
    ? receipt.payment
    : null;

  const invoice =
    payment?.invoice && isPopulatedInvoice(payment.invoice)
      ? payment.invoice
      : null;

  const issuedBy = getPersonName(receipt.issuedBy);
  const studentName = getPersonName(receipt.student);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/account-officer-dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void fetchReceipt()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Printer className="h-4 w-4" />
            Print receipt
          </button>
        </div>
      </div>

      <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        <header className="bg-emerald-900 px-6 py-8 text-white sm:px-10">
          <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-900">
                <School className="h-8 w-8" />
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-wide sm:text-2xl">
                  DEENWAY ISLAMIC SCHOOL
                </h1>
                <p className="mt-1 text-sm text-emerald-100">
                  Official Payment Receipt
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-700 bg-emerald-800/70 px-5 py-3 text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">
                Receipt Number
              </p>
              <p className="mt-1 text-lg font-bold">{receipt.receiptNumber}</p>
            </div>
          </div>
        </header>

        <div className="p-6 sm:p-10">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-gray-200 pb-6 sm:flex-row">
            <div>
              <p className="text-sm text-gray-500">Amount received</p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-800 sm:text-4xl">
                {formatMoney(receipt.amount)}
              </p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Payment receipt issued
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-sm text-gray-500">Date issued</p>
              <p className="mt-1 font-semibold text-gray-900">
                {formatDate(receipt.issuedDate)}
              </p>
              <p className="mt-3 text-sm text-gray-500">Payment method</p>
              <p className="mt-1 font-semibold text-gray-900">
                {receipt.paymentMethod}
              </p>
            </div>
          </div>

          <section className="mb-8">
            <h2 className="mb-4 text-base font-bold text-gray-900">
              Student information
            </h2>

            <div className="grid gap-4 rounded-xl border border-gray-200 bg-gray-50 p-5 sm:grid-cols-2">
              <Info label="Student name" value={studentName} />
              <Info
                label="Admission number"
                value={student?.admissionNo || "Not available"}
              />
              <Info
                label="Class"
                value={student?.className || "Not available"}
              />
              <Info
                label="Guardian name"
                value={student?.guardianName || "Not available"}
              />
              <Info
                label="Guardian phone"
                value={student?.guardianPhone || "Not available"}
              />
              <Info
                label="Guardian email"
                value={student?.guardianEmail || "Not available"}
              />
            </div>
          </section>

          <section className="mb-8">
            <h2 className="mb-4 text-base font-bold text-gray-900">
              Payment details
            </h2>

            <div className="overflow-hidden rounded-xl border border-gray-200">
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                <Info
                  label="Payment reference"
                  value={
                    payment?.paymentReference ||
                    payment?.transactionReference ||
                    "Not available"
                  }
                />
                <Info
                  label="Payment date"
                  value={formatDate(payment?.paymentDate)}
                />
                <Info
                  label="Invoice number"
                  value={invoice?.invoiceNumber || "Not available"}
                />
                <Info
                  label="Academic session"
                  value={getRecordLabel(invoice?.academicSession)}
                />
                <Info
                  label="Term"
                  value={invoice?.term || "Not available"}
                />
                <Info label="Issued by" value={issuedBy} />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-gray-200 bg-emerald-50 px-5 py-4">
                <span className="font-semibold text-gray-800">
                  Total amount received
                </span>
                <span className="text-xl font-extrabold text-emerald-900">
                  {formatMoney(receipt.amount)}
                </span>
              </div>
            </div>
          </section>

          {(receipt.description || receipt.notes) && (
            <section className="mb-8 rounded-xl border border-gray-200 p-5">
              <h2 className="mb-3 font-bold text-gray-900">
                Additional information
              </h2>

              {receipt.description && (
                <Info label="Description" value={receipt.description} />
              )}

              {receipt.notes && (
                <div className="mt-4">
                  <Info label="Notes" value={receipt.notes} />
                </div>
              )}
            </section>
          )}

          <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/60 p-5 text-center">
            <ShieldCheck className="mx-auto h-7 w-7 text-emerald-800" />
            <p className="mt-2 font-bold text-gray-900">
              Thank you for your payment
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Please keep this receipt for your records.
            </p>
          </div>

          <footer className="mt-8 border-t border-gray-200 pt-5 text-center text-xs text-gray-500">
            Receipt reference: {receipt._id}
            <p className="mt-1">
              Generated by Deenway Islamic School Management System
            </p>
          </footer>
        </div>
      </article>

      {invoice?._id && (
        <div className="mt-5 print:hidden">
          <Link
            href={`/account-officer-dashboard/invoices/${invoice._id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to invoice
          </Link>
        </div>
      )}

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          body {
            background: white !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          body * {
            visibility: hidden;
          }

          article,
          article * {
            visibility: visible;
          }

          article {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
          }
        }
      `}</style>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-gray-900">
        {value}
      </p>
    </div>
  );
}
