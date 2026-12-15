
"use client";

import { useEffect, useState } from "react";
import { CalendarDays, LoaderCircle, Save } from "lucide-react";
import toast from "react-hot-toast";

type Status = "Present" | "Absent" | "Late" | "On Leave";

type Staff = {
  id: string;
  fullName: string;
  email: string;
};

type Entry = {
  status: Status;
  checkInTime: string;
  checkOutTime: string;
  remarks: string;
};

export default function StaffAttendancePage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [date, setDate] = useState(
    new Date().toLocaleDateString("en-CA"),
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      try {
        const response = await fetch(
          "/api/teachers?limit=500",
          { cache: "no-store" },
        );

        if (!response.ok) throw new Error("Could not load staff.");

        const result: unknown = await response.json();
        const data = result as Record<string, unknown>;

        const list = Array.isArray(result)
          ? result
          : Array.isArray(data.teachers)
            ? data.teachers
            : Array.isArray(data.data)
              ? data.data
              : [];

        const normalized: Staff[] = list.map(
          (item: Record<string, unknown>) => ({
            id: String(item.id ?? item._id ?? ""),
            fullName: String(
              item.fullName ??
              [item.firstName, item.middleName, item.lastName]
                .filter(Boolean).join(" "),
            ),
            email: String(item.email ?? ""),
          }),
        ).filter((item: Staff) => item.id);

        if (!cancelled) setStaff(normalized);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error ? error.message : "Loading failed.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadExisting() {
      try {
        const response = await fetch(
          `/api/staff-attendance?date=${encodeURIComponent(date)}`,
          { cache: "no-store" },
        );

        if (!response.ok) throw new Error("Could not load attendance.");

        const result = await response.json();
        const next: Record<string, Entry> = {};

        for (const record of result.attendance ?? []) {
          const person = record.staff;
          const id = typeof person === "string"
            ? person
            : person?.id ?? person?._id;

          if (!id) continue;

          next[String(id)] = {
            status: record.status,
            checkInTime: record.checkInTime ?? "",
            checkOutTime: record.checkOutTime ?? "",
            remarks: record.remarks ?? "",
          };
        }

        if (!cancelled) setEntries(next);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error ? error.message : "Loading failed.",
          );
        }
      }
    }

    void loadExisting();

    return () => {
      cancelled = true;
    };
  }, [date]);

  function update(id: string, changes: Partial<Entry>) {
    setEntries((previous) => ({
      ...previous,
      [id]: {
        ...(previous[id] ?? {
          status: "Present",
          checkInTime: "",
          checkOutTime: "",
          remarks: "",
        }),
        ...changes,
      },
    }));
  }

  async function save() {
    if (!staff.length) {
      toast.error("No staff records are available.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/staff-attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          records: staff.map((person) => ({
            staffId: person.id,
            status: entries[person.id]?.status ?? "Present",
            checkInTime: entries[person.id]?.checkInTime ?? "",
            checkOutTime: entries[person.id]?.checkOutTime ?? "",
            remarks: entries[person.id]?.remarks ?? "",
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Unable to save attendance.");
      }

      toast.success(`Saved attendance for ${result.saved} staff members.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Saving failed.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f8f7] p-4 text-slate-800 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-semibold text-emerald-700">
          DEENWAY ISLAMIC SCHOOL
        </p>

        <h1 className="mt-2 text-3xl font-bold">Staff Attendance</h1>

        <p className="mt-2 text-sm text-slate-500">
          Record daily staff presence and working hours.
        </p>

        <div className="my-6 flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-white p-5">
          <label className="text-sm font-medium">
            Attendance date
            <span className="mt-2 flex items-center gap-2 rounded-xl border p-3">
              <CalendarDays size={18} />
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </span>
          </label>

          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || loading || staff.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#104b32] px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving
              ? <LoaderCircle size={18} className="animate-spin" />
              : <Save size={18} />}
            {saving ? "Saving..." : "Save attendance"}
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border bg-white">
          {loading ? (
            <p className="p-10 text-center text-slate-500">
              Loading staff records...
            </p>
          ) : staff.length === 0 ? (
            <p className="p-10 text-center text-slate-500">
              No staff records found. Check your teachers API.
            </p>
          ) : (
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Staff member</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Clock in</th>
                  <th className="p-4">Clock out</th>
                  <th className="p-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {staff.map((person) => {
                  const entry = entries[person.id] ?? {
                    status: "Present" as Status,
                    checkInTime: "",
                    checkOutTime: "",
                    remarks: "",
                  };

                  return (
                    <tr key={person.id}>
                      <td className="p-4">
                        <p className="font-semibold">{person.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {person.email}
                        </p>
                      </td>
                      <td className="p-4">
                        <select
                          value={entry.status}
                          onChange={(event) =>
                            update(person.id, {
                              status: event.target.value as Status,
                            })
                          }
                          className="rounded-lg border p-2"
                        >
                          <option value="Present">Present</option>
                          <option value="Absent">Absent</option>
                          <option value="Late">Late</option>
                          <option value="On Leave">On Leave</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <input
                          type="time"
                          value={entry.checkInTime}
                          onChange={(event) =>
                            update(person.id, {
                              checkInTime: event.target.value,
                            })
                          }
                          className="rounded-lg border p-2"
                        />
                      </td>
                      <td className="p-4">
                        <input
                          type="time"
                          value={entry.checkOutTime}
                          onChange={(event) =>
                            update(person.id, {
                              checkOutTime: event.target.value,
                            })
                          }
                          className="rounded-lg border p-2"
                        />
                      </td>
                      <td className="p-4">
                        <input
                          value={entry.remarks}
                          onChange={(event) =>
                            update(person.id, {
                              remarks: event.target.value,
                            })
                          }
                          maxLength={500}
                          placeholder="Optional"
                          className="rounded-lg border p-2"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
}
