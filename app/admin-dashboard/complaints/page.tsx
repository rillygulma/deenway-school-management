"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock3, Loader2, MessageSquareText, RefreshCw, Search, Send } from "lucide-react";
import toast from "react-hot-toast";

type Complaint = {
  _id: string;
  complaintNo: string;
  guardianName: string;
  guardianEmail?: string;
  guardianPhone?: string;
  studentName?: string;
  subject: string;
  category: string;
  description: string;
  priority: string;
  status: string;
  adminResponse?: string;
  createdAt: string;
};

const statuses = ["Submitted", "Under Review", "In Progress", "Resolved", "Closed"];
const priorities = ["Low", "Normal", "High", "Urgent"];

export default function AdminComplaintsPage() {
  const [items, setItems] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [saving, setSaving] = useState(false);
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("Under Review");
  const [priority, setPriority] = useState("Normal");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "All") params.set("status", statusFilter);
      const res = await fetch(`/api/complaints?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Failed to load complaints.");
      setItems(data.complaints ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load complaints.");
    } finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [load]);

  function openComplaint(item: Complaint) {
    setSelected(item);
    setResponse(item.adminResponse ?? "");
    setStatus(item.status);
    setPriority(item.priority);
  }

  async function saveChanges() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/complaints/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, priority, adminResponse: response }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Failed to update complaint.");
      toast.success("Complaint updated.");
      setSelected(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update complaint.");
    } finally { setSaving(false); }
  }

  const count = (value: string) => items.filter((item) => value === "Open" ? !["Resolved", "Closed"].includes(item.status) : value === "Resolved" ? ["Resolved", "Closed"].includes(item.status) : item.status === value).length;

  return <main className="min-h-screen bg-[#f6f8f7] px-4 py-7 text-slate-800 sm:px-7 lg:px-10">
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><p className="text-sm font-medium text-[#1b5e3f]">School administration</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Complaints Management</h1><p className="mt-2 text-sm text-slate-500">Review guardian concerns, respond, and update progress.</p></div>
        <button onClick={() => void load()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50"><RefreshCw size={16} /> Refresh</button>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric title="Loaded complaints" value={items.length} icon={<MessageSquareText size={20} />} />
        <Metric title="Open" value={count("Open")} icon={<Clock3 size={20} />} />
        <Metric title="Under review" value={count("Under Review")} icon={<AlertCircle size={20} />} />
        <Metric title="Resolved / closed" value={count("Resolved")} icon={<CheckCircle2 size={20} />} />
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between sm:p-6">
          <div className="relative w-full md:max-w-sm"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search complaint, guardian, student..." className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-[#1b5e3f]" /></div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1b5e3f]"><option>All</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select>
        </div>
        {error && <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}<p className="mt-1 text-xs">Check that the authentication adapter is connected and your account has an administrator role.</p></div>}
        {loading ? <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#1b5e3f]" /></div> : items.length === 0 ? <div className="py-16 text-center text-sm text-slate-500">No complaints match your filters.</div> :
          <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-4">Complaint</th><th className="px-4 py-4">Guardian</th><th className="px-4 py-4">Category</th><th className="px-4 py-4">Priority</th><th className="px-4 py-4">Status</th><th className="px-5 py-4">Submitted</th><th className="px-5 py-4">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{items.map((item) => <tr key={item._id} className="hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold text-slate-800">{item.subject}</p><p className="mt-1 text-xs text-slate-400">{item.complaintNo}</p>{item.studentName && <p className="mt-1 text-xs text-slate-500">Student: {item.studentName}</p>}</td><td className="px-4 py-4"><p className="font-medium">{item.guardianName}</p><p className="mt-1 text-xs text-slate-500">{item.guardianPhone || item.guardianEmail || "—"}</p></td><td className="px-4 py-4 text-slate-600">{item.category}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.priority === "Urgent" || item.priority === "High" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}>{item.priority}</span></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "Resolved" || item.status === "Closed" ? "bg-emerald-50 text-emerald-700" : item.status === "In Progress" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700"}`}>{item.status}</span></td><td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</td><td className="px-5 py-4"><button onClick={() => openComplaint(item)} className="rounded-lg bg-[#e7f3ec] px-3 py-2 text-xs font-bold text-[#145337] hover:bg-[#d6eadf]">Review</button></td></tr>)}</tbody></table></div>}
      </section>
    </div>

    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="complaint-dialog-title">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:p-6"><div><p className="text-xs font-bold text-[#1b5e3f]">{selected.complaintNo}</p><h2 id="complaint-dialog-title" className="mt-1 text-xl font-bold text-slate-900">{selected.subject}</h2><p className="mt-1 text-sm text-slate-500">Submitted by {selected.guardianName} · {new Date(selected.createdAt).toLocaleString()}</p></div><button onClick={() => setSelected(null)} className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">Close</button></div>
        <div className="space-y-5 p-5 sm:p-6"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Description</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selected.description}</p></div>
          <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Status<select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal">{statuses.map((value) => <option key={value}>{value}</option>)}</select></label><label className="text-sm font-semibold text-slate-700">Priority<select value={priority} onChange={(e) => setPriority(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal">{priorities.map((value) => <option key={value}>{value}</option>)}</select></label></div>
          <label className="block text-sm font-semibold text-slate-700">Response to guardian<textarea rows={5} maxLength={5000} value={response} onChange={(e) => setResponse(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal outline-none focus:border-[#1b5e3f]" placeholder="Write an update or response..." /></label>
          <div className="flex justify-end gap-3"><button onClick={() => setSelected(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button disabled={saving} onClick={() => void saveChanges()} className="inline-flex items-center gap-2 rounded-xl bg-[#145337] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Save update</button></div>
        </div>
      </div>
    </div>}
  </main>;
}

function Metric({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return <article className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="rounded-xl bg-[#e7f3ec] p-3 text-[#145337]">{icon}</div><div><p className="text-sm text-slate-500">{title}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p></div></article>;
}
