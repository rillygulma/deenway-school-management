
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";

type Student = {
  _id?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  admissionNo?: string;
  className?: string;
};

type Payment = {
  paymentReference?: string;
  transactionReference?: string;
};

type Receipt = {
  _id: string;
  receiptNumber: string;
  student: Student | string;
  payment: Payment | string;
  amount: number;
  paymentMethod: string;
  issuedDate: string;
};

type ReceiptResponse = {
  success: boolean;
  message?: string;
  data?: Receipt[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);

const date = (value: string) => {
  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-NG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(parsed);
};

function studentName(student: Student | string): string {
  if (typeof student === "string") return "Student details unavailable";

  return (
    student.fullName ||
    [student.firstName, student.lastName].filter(Boolean).join(" ") ||
    "Student details unavailable"
  );
}

function studentAdmission(student: Student | string): string {
  return typeof student === "string" ? "—" : student.admissionNo || "—";
}

function studentClass(student: Student | string): string {
  return typeof student === "string" ? "—" : student.className || "—";
}

function paymentReference(payment: Payment | string): string {
  if (typeof payment === "string") return "—";

  return payment.paymentReference || payment.transactionReference || "—";
}

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [studentId, setStudentId] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchReceipts = useCallback(async () => {
    setLoading(true);

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });

      if (search) params.set("search", search);
      if (studentId.trim()) params.set("student", studentId.trim());

      const response = await fetch(
        `/api/account-officer/receipts?${params.toString()}`,
        { cache: "no-store" },
      );

      const result: ReceiptResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load receipts.");
      }

      setReceipts(result.data || []);
      setTotal(result.pagination?.total || 0);
      setPages(result.pagination?.pages || 0);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load receipts.";

      toast.error(message);
      setReceipts([]);
      setTotal(0);
      setPages(0);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, studentId]);

  useEffect(() => {
    void fetchReceipts();
  }, [fetchReceipts]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStudentId("");
    setPage(1);
  }

  const pageAmount = receipts.reduce(
    (sum, receipt) => sum + (Number(receipt.amount) || 0),
    0,
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/account-officer-dashboard"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-emerald-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>

          <h1 className="text-3xl font-bold text-gray-900">Receipts</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage school payment receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchReceipts()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <Summary
          title="Total receipts"
          value={total.toLocaleString("en-NG")}
          description="Receipts matching your filters"
          icon={<FileText className="h-5 w-5" />}
        />
        <Summary
          title="Amount on this page"
          value={money(pageAmount)}
          description="Total of currently displayed receipts"
          icon={<Wallet className="h-5 w-5" />}
        />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto]"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search receipt number"
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <input
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            placeholder="Student MongoDB ID (optional)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Search className="h-4 w-4" />
            Search
          </button>

          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold hover:bg-gray-50"
          >
            <X className="h-4 w-4" />
            Clear
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-500">{total} receipt(s) found</p>

          <label className="flex items-center gap-2 text-sm text-gray-600">
            Rows
            <select
              value={limit}
              onChange={(event) => {
                setLimit(Number(event.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Receipt records</h2>
        </div>

        {loading ? (
          <div className="flex min-h-60 items-center justify-center gap-3 text-emerald-800">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading receipts...
          </div>
        ) : receipts.length === 0 ? (
          <div className="flex min-h-60 flex-col items-center justify-center px-5 text-center">
            <FileText className="h-10 w-10 text-gray-300" />
            <h3 className="mt-3 font-semibold text-gray-900">
              No receipts found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Try another search or clear your filters.
            </p>
            {(search || studentId) && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 text-sm font-semibold text-emerald-800"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] divide-y divide-gray-200 text-left">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "Receipt number",
                      "Student",
                      "Payment reference",
                      "Method",
                      "Amount",
                      "Date issued",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {receipts.map((receipt) => (
                    <tr key={receipt._id} className="hover:bg-emerald-50/40">
                      <td className="px-5 py-4">
                        <Link
                          href={`/account-officer-dashboard/receipts/${receipt._id}`}
                          className="font-semibold text-emerald-800 hover:underline"
                        >
                          {receipt.receiptNumber}
                        </Link>
                        <p className="mt-1 text-xs text-gray-500">
                          {studentAdmission(receipt.student)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-900">
                          {studentName(receipt.student)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {studentClass(receipt.student)}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600">
                        {paymentReference(receipt.payment)}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600">
                        {receipt.paymentMethod}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-bold text-gray-900">
                        {money(receipt.amount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                        {date(receipt.issuedDate)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <Link
                            href={`/account-officer-dashboard/receipts/${receipt._id}`}
                            title="View receipt"
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/account-officer-dashboard/receipts/${receipt._id}`}
                            title="Open receipt for printing"
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
                          >
                            <Printer className="h-4 w-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-gray-500">
                Showing {(page - 1) * limit + 1}–
                {Math.min(page * limit, total)} of {total} receipts
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <span className="text-sm text-gray-600">
                  Page {page} of {Math.max(pages, 1)}
                </span>

                <button
                  type="button"
                  disabled={page >= pages || loading || pages === 0}
                  onClick={() => setPage((current) => current + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function Summary({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 break-words text-xl font-bold text-gray-900">
            {value}
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
          {icon}
        </div>
      </div>
      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}
