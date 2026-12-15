"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, LoaderCircle, Save, Search } from "lucide-react";
import toast from "react-hot-toast";

type AttendanceStatus = "Present" | "Absent" | "Late" | "Excused";

type SchoolClass = {
  id: string;
  _id?: string;
  name: string;
  section: string;
  academicSession: string;
  status?: "Active" | "Inactive";
  studentCount?: number;
};

type Student = {
  id: string;
  fullName: string;
  admissionNo: string;
};

type AttendanceEntry = {
  status: AttendanceStatus;
  checkInTime: string;
  remarks: string;
};

type ApiRecord = Record<string, unknown>;

type ClassesResponse = {
  success?: boolean;
  data?: ApiRecord[];
  classes?: ApiRecord[];
  message?: string;
};

type AssignmentsResponse = {
  success?: boolean;
  data?: ApiRecord[];
  assignments?: ApiRecord[];
  message?: string;
};

type AttendanceResponse = {
  success?: boolean;
  data?: ApiRecord[];
  attendance?: ApiRecord[];
  message?: string;
};

function getId(item: ApiRecord): string {
  const value = item.id ?? item._id;
  return value == null ? "" : String(value);
}

function getRecords(payload: unknown, keys: string[]): ApiRecord[] {
  if (Array.isArray(payload)) return payload as ApiRecord[];
  if (!payload || typeof payload !== "object") return [];

  const record = payload as ApiRecord;
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as ApiRecord[];
  }
  return [];
}

function getStudentFromAssignment(assignment: ApiRecord): Student | null {
  const rawStudent = assignment.student;
  if (!rawStudent || typeof rawStudent !== "object") return null;

  const student = rawStudent as ApiRecord;
  const id = getId(student);
  const fullName = String(
    student.fullName ??
      [student.firstName, student.middleName, student.lastName]
        .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
        .join(" "),
  ).trim();

  if (!id) return null;
  return {
    id,
    fullName: fullName || "Unnamed student",
    admissionNo: String(student.admissionNo ?? ""),
  };
}

function getTodayLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function StudentAttendancePage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [entries, setEntries] = useState<Record<string, AttendanceEntry>>({});
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(getTodayLocal);
  const [search, setSearch] = useState("");
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedClass = useMemo(
    () => classes.find((item) => item.id === classId),
    [classes, classId],
  );

  const loadClasses = useCallback(async () => {
    setLoadingClasses(true);
    try {
      // Your /api/classes returns { success, count, data: [...] }.
      const response = await fetch("/api/classes?status=Active", {
        cache: "no-store",
      });
      const payload = (await response.json()) as ClassesResponse;
      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Unable to load classes.");
      }

      const classRecords = getRecords(payload, ["data", "classes", "results"]);
      const normalized = classRecords
        .map((item) => ({
          id: getId(item),
          _id: item._id == null ? undefined : String(item._id),
          name: String(item.name ?? "").trim(),
          section: String(item.section ?? "").trim(),
          academicSession: String(item.academicSession ?? "").trim(),
          status: item.status === "Inactive" ? "Inactive" as const : "Active" as const,
          studentCount: typeof item.studentCount === "number" ? item.studentCount : undefined,
        }))
        .filter((item) => item.id.length > 0 && item.name.length > 0);

      setClasses(normalized);
      setClassId((currentId) =>
        currentId && normalized.some((item) => item.id === currentId)
          ? currentId
          : normalized[0]?.id ?? "",
      );

      if (normalized.length === 0) {
        toast.error("No active classes were returned by /api/classes.");
      }
    } catch (error: unknown) {
      console.error("Student attendance: class loading failed", error);
      toast.error(error instanceof Error ? error.message : "Unable to load classes.");
      setClasses([]);
      setClassId("");
    } finally {
      setLoadingClasses(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    queueMicrotask(() => {
      if (active) {
        void loadClasses();
      }
    });

    return () => {
      active = false;
    };
  }, [loadClasses]);

  // Students are loaded from active ClassAssignment records for the selected class/session.
  useEffect(() => {
    if (!selectedClass || !classId) {
      return;
    }

    let cancelled = false;
    const academicSession = selectedClass.academicSession;

    async function loadAssignedStudents() {
      setLoadingStudents(true);
      setStudents([]);
      setEntries({});

      try {
        const query = new URLSearchParams({
          classId,
          academicSession,
          status: "Active",
        });
        const response = await fetch(`/api/class-assignments?${query.toString()}`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as AssignmentsResponse;

        if (!response.ok || payload.success === false) {
          throw new Error(
            payload.message ||
              "Unable to load students assigned to this class. Check /api/class-assignments.",
          );
        }

        const assignmentRecords = getRecords(payload, ["data", "assignments", "results"]);
        const normalizedStudents = assignmentRecords
          .map(getStudentFromAssignment)
          .filter((student): student is Student => student !== null)
          .filter((student, index, list) => list.findIndex((item) => item.id === student.id) === index)
          .sort((a, b) => a.fullName.localeCompare(b.fullName));

        if (cancelled) return;
        setStudents(normalizedStudents);
        if (normalizedStudents.length === 0) {
          toast("No active student assignments were found for this class and session.");
        }
      } catch (error: unknown) {
        if (!cancelled) {
          console.error("Student attendance: assignment loading failed", error);
          toast.error(error instanceof Error ? error.message : "Unable to load assigned students.");
        }
      } finally {
        if (!cancelled) setLoadingStudents(false);
      }
    }

    void loadAssignedStudents();
    return () => {
      cancelled = true;
    };
  }, [classId, selectedClass]);

  // Load saved attendance for the chosen class and date.
  useEffect(() => {
    if (!classId || !date) {
      return;
    }

    let cancelled = false;

    async function loadExistingAttendance() {
      try {
        const query = new URLSearchParams({ classId, date });
        const response = await fetch(`/api/student-attendance?${query.toString()}`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as AttendanceResponse;
        if (!response.ok || payload.success === false) {
          throw new Error(payload.message || "Could not load saved attendance.");
        }

        const records = getRecords(payload, ["attendance", "data", "results"]);
        const next: Record<string, AttendanceEntry> = {};

        for (const record of records) {
          const rawStudent = record.student;
          const studentId =
            typeof rawStudent === "string"
              ? rawStudent
              : rawStudent && typeof rawStudent === "object"
                ? getId(rawStudent as ApiRecord)
                : "";
          if (!studentId) continue;

          const rawStatus = String(record.status ?? "Present");
          const status: AttendanceStatus = ["Present", "Absent", "Late", "Excused"].includes(rawStatus)
            ? (rawStatus as AttendanceStatus)
            : "Present";
          next[studentId] = {
            status,
            checkInTime: String(record.checkInTime ?? ""),
            remarks: String(record.remarks ?? ""),
          };
        }

        if (!cancelled) setEntries(next);
      } catch (error: unknown) {
        if (!cancelled) {
          console.error("Student attendance: existing attendance loading failed", error);
          toast.error(error instanceof Error ? error.message : "Could not load saved attendance.");
        }
      }
    }

    void loadExistingAttendance();
    return () => {
      cancelled = true;
    };
  }, [classId, date]);

  const visibleStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return students;
    return students.filter((student) =>
      `${student.fullName} ${student.admissionNo}`.toLowerCase().includes(term),
    );
  }, [students, search]);

  const updateEntry = (studentId: string, changes: Partial<AttendanceEntry>) => {
    setEntries((previous) => ({
      ...previous,
      [studentId]: {
        status: changes.status ?? previous[studentId]?.status ?? "Present",
        checkInTime: changes.checkInTime ?? previous[studentId]?.checkInTime ?? "",
        remarks: changes.remarks ?? previous[studentId]?.remarks ?? "",
      },
    }));
  };

  async function saveAttendance() {
    if (!selectedClass || !date || students.length === 0) {
      toast.error("Select a class that has active student assignments.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/student-attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClass.id,
          academicSession: selectedClass.academicSession,
          date,
          records: students.map((student) => ({
            studentId: student.id,
            status: entries[student.id]?.status ?? "Present",
            checkInTime: entries[student.id]?.checkInTime ?? "",
            remarks: entries[student.id]?.remarks ?? "",
          })),
        }),
      });
      const result = (await response.json()) as { message?: string; saved?: number; success?: boolean };
      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to save attendance.");
      }
      toast.success(`Saved attendance for ${result.saved ?? students.length} students.`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Saving attendance failed.");
    } finally {
      setSaving(false);
    }
  }

  const counts = useMemo(() => {
    const initial = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    for (const student of visibleStudents) {
      const status = entries[student.id]?.status ?? "Present";
      initial[status] += 1;
    }
    return initial;
  }, [visibleStudents, entries]);

  const isLoading = loadingClasses || loadingStudents;

  return (
    <main className="min-h-screen bg-[#f6f8f7] p-4 text-slate-800 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7">
          <p className="text-sm font-semibold text-emerald-700">DEENWAY ISLAMIC SCHOOL</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Student Attendance</h1>
          <p className="mt-2 text-sm text-slate-500">
            Select a class, choose a date, and record attendance for its active student assignments.
          </p>
        </header>

        <section className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-3">
          <label className="text-sm font-medium">
            Class
            <select
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              disabled={loadingClasses}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-emerald-700 disabled:bg-slate-100"
            >
              <option value="">{loadingClasses ? "Loading classes..." : "Select a class"}</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{item.section ? ` - ${item.section}` : ""} · {item.academicSession}
                </option>
              ))}
            </select>
            {selectedClass && (
              <span className="mt-1 block text-xs text-slate-500">
                {selectedClass.studentCount ?? 0} active assignment(s) reported by the class API
              </span>
            )}
          </label>

          <label className="text-sm font-medium">
            Attendance date
            <span className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 p-3">
              <CalendarDays size={18} className="text-slate-400" />
              <input type="date" value={date} onChange={(event) => { setEntries({}); setDate(event.target.value); }} className="w-full outline-none" />
            </span>
          </label>

          <label className="text-sm font-medium">
            Search students
            <span className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 p-3">
              <Search size={18} className="text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or admission number" className="w-full outline-none" />
            </span>
          </label>
        </section>

        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([ ["Present", counts.Present], ["Absent", counts.Absent], ["Late", counts.Late], ["Excused", counts.Excused] ] as const).map(([label, count]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold">{count}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div>
              <h2 className="font-bold">{selectedClass ? `${selectedClass.name}${selectedClass.section ? ` - ${selectedClass.section}` : ""}` : "Choose a class"}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {visibleStudents.length} student(s) displayed · {selectedClass?.academicSession ?? "No session selected"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void saveAttendance()}
              disabled={saving || isLoading || students.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#104b32] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}
              {saving ? "Saving..." : "Save attendance"}
            </button>
          </div>

          {isLoading ? (
            <div className="p-12 text-center text-slate-500">Loading class and student assignments...</div>
          ) : !selectedClass ? (
            <div className="p-12 text-center text-slate-500">Select an active class to view its students.</div>
          ) : visibleStudents.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No students found for this class and academic session. Confirm that active ClassAssignment records exist.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">Admission No.</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Check-in</th>
                    <th className="px-5 py-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleStudents.map((student) => {
                    const entry = entries[student.id] ?? { status: "Present" as AttendanceStatus, checkInTime: "", remarks: "" };
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-medium">{student.fullName}</td>
                        <td className="px-5 py-4 text-slate-500">{student.admissionNo || "—"}</td>
                        <td className="px-5 py-4">
                          <select value={entry.status} onChange={(event) => updateEntry(student.id, { status: event.target.value as AttendanceStatus })} className="rounded-lg border border-slate-200 bg-white p-2">
                            <option value="Present">Present</option>
                            <option value="Absent">Absent</option>
                            <option value="Late">Late</option>
                            <option value="Excused">Excused</option>
                          </select>
                        </td>
                        <td className="px-5 py-4">
                          <input type="time" value={entry.checkInTime} onChange={(event) => updateEntry(student.id, { checkInTime: event.target.value })} className="rounded-lg border border-slate-200 p-2" />
                        </td>
                        <td className="px-5 py-4">
                          <input value={entry.remarks} onChange={(event) => updateEntry(student.id, { remarks: event.target.value })} maxLength={500} placeholder="Optional" className="w-36 rounded-lg border border-slate-200 p-2" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
