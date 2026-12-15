
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Search,
  Users,
  Phone,
  Mail,
  MapPin,
  GraduationCap,
  UserRound,
  LoaderCircle,
  X,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "react-hot-toast";

type GuardianStudent = {
  id: string;
  fullName: string;
  admissionNo: string;
  className: string;
  academicSession: string;
  status: string;
};

type Guardian = {
  guardianName: string;
  guardianPhone: string;
  guardianRelationship: string;
  guardianEmail: string;
  guardianAddress: string;
  students: GuardianStudent[];
};

type GuardiansResponse = {
  success: boolean;
  count: number;
  data: Guardian[];
  message?: string;
};

export default function GuardiansPage() {
  const [search, setSearch] = useState("");
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const query = search.trim();

    if (query.length < 2) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);

        const response = await fetch(
          `/api/guardians?search=${encodeURIComponent(query)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result: GuardiansResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to search guardians.",
          );
        }

        setGuardians(result.data);
        setSearched(true);
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to search guardians.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const clearSearch = () => {
    setSearch("");
    setGuardians([]);
    setSearched(false);
  };

  const totalStudents = guardians.reduce(
    (total, guardian) => total + guardian.students.length,
    0,
  );

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-6 sm:px-8">
          <Link
            href="/admin-dashboard"
            aria-label="Back to dashboard"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
              Student Management
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Guardian Directory
            </h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
              <Users size={23} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Find a parent or guardian
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search using a guardian&apos;s name, phone number,
                or a student&apos;s name.
              </p>
            </div>
          </div>

          <div className="relative mt-6">
            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                const value = event.target.value;
                setSearch(value);

                if (value.trim().length < 2) {
                  setGuardians([]);
                  setSearched(false);
                  setLoading(false);
                }
              }}
              placeholder="e.g. 08031234567 or Amina Yusuf"
              aria-label="Search guardians by name or phone"
              className="h-14 w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-12 text-sm outline-none transition focus:border-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-700/10"
            />

            {search && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            )}
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Enter at least 2 characters to begin searching.
          </p>
        </section>

        {searched && !loading && guardians.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                Guardians found
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {guardians.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                Linked students in results
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-800">
                {totalStudents}
              </p>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
            <LoaderCircle
              size={21}
              className="animate-spin"
            />
            Searching guardian records...
          </div>
        )}

        {!loading && searched && guardians.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <Users
              size={36}
              className="mx-auto text-slate-300"
            />
            <h3 className="mt-4 font-bold text-slate-800">
              No guardians found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try another name or phone number, or check the
              guardian details in the student records.
            </p>
          </div>
        )}

        {!loading && !searched && (
          <div className="py-16 text-center">
            <Search
              size={36}
              className="mx-auto text-slate-300"
            />
            <p className="mt-4 text-sm text-slate-500">
              Guardian search results will appear here.
            </p>
          </div>
        )}

        {!loading && guardians.length > 0 && (
          <section className="mt-6 space-y-5">
            {guardians.map((guardian) => (
              <article
                key={
                  guardian.guardianPhone ||
                  guardian.guardianName
                }
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-col gap-5 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                      <UserRound size={27} />
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {guardian.guardianName || "Unnamed guardian"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {guardian.guardianRelationship || "Guardian"}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                          {guardian.students.length}{" "}
                          {guardian.students.length === 1
                            ? "student"
                            : "students"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {guardian.guardianPhone && (
                      <a
                        href={`tel:${guardian.guardianPhone}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
                      >
                        <Phone size={16} />
                        Call guardian
                      </a>
                    )}

                    {guardian.guardianPhone && (
                      <a
                        href={`https://wa.me/${guardian.guardianPhone.replace(/\D/g, "").replace(/^0/, "234")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        WhatsApp
                        <ArrowUpRight size={15} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <ContactDetail
                    icon={<Phone size={17} />}
                    label="Phone number"
                    value={guardian.guardianPhone}
                  />

                  <ContactDetail
                    icon={<Mail size={17} />}
                    label="Email address"
                    value={guardian.guardianEmail}
                  />

                  <ContactDetail
                    icon={<MapPin size={17} />}
                    label="Residential address"
                    value={guardian.guardianAddress}
                  />
                </div>

                <div className="border-t border-slate-100 bg-slate-50/70 p-5 sm:p-6">
                  <h4 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
                    <GraduationCap
                      size={19}
                      className="text-emerald-800"
                    />
                    Associated students
                  </h4>

                  <div className="space-y-3">
                    {guardian.students.map((student) => (
                      <div
                        key={student.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {student.fullName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Admission No:{" "}
                            {student.admissionNo || "Not assigned"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                            {student.className || "Class not assigned"}
                          </span>

                          <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                            {student.academicSession || "Session not assigned"}
                          </span>

                          <Link
                            href={`/admin-dashboard/students/${student.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            View student
                            <ArrowUpRight size={14} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function ContactDetail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-emerald-800">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-slate-700">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}
