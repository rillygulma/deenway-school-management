"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock3, FileText, Loader2, Plus, RefreshCw, Send } from "lucide-react";
import toast from "react-hot-toast";

type Complaint = {
  _id: string;
  complaintNo: string;
  subject: string;
  category: string;
  description: string;
  priority: string;
  status: string;
  studentName?: string;
  adminResponse?: string;
  createdAt: string;
};

const categories = ["Academic", "Fees & Payments", "Staff", "Facilities", "Safety", "Transportation", "Other"];
const priorities = ["Low", "Normal", "High", "Urgent"];

function statusClass(status: string) {
  if (status === "Resolved" || status === "Closed") return "bg-emerald-50 text-emerald-700";
  if (status === "In Progress") return "bg-blue-50 text-blue-700";
  if (status === "Under Review") return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-700";
}

export default function GuardianComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ subject: "", category: "Other", priority: "Normal", description: "", studentId: "" });

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/complaints", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Could not load complaints.");
      setComplaints(data.complaints ?? []);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not load complaints.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadComplaints(); }, [loadComplaints]);

  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Could not submit complaint.");
      toast.success("Your complaint has been submitted.");
      setForm({ subject: "", category: "Other", priority: "Normal", description: "", studentId: "" });
      setShowForm(false);
      await loadComplaints();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not submit complaint.");
    } finally {
      setSubmitting(false);
    }
  }

  const openCount = complaints.filter((item) => !["Resolved", "Closed"].includes(item.status)).length;
  const resolvedCount = complaints.filter((item) => ["Resolved", "Closed"].includes(item.status)).length;

  return (
    <main className="min-h-screen bg-[#f6f8f7] px-4 py-7 text-slate-800 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#1b5e3f]">Guardian Portal</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Complaints & Support</h1>
            <p className="mt-2 text-sm text-slate-500">Submit a concern and track the school's response.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void loadComplaints()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50">
              <RefreshCw size={16} /> Refresh
            </button>
            <button onClick={() => setShowForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-[#145337] px-4 py-3 text-sm font-semibold text-white hover:bg-[#10432c]">
              <Plus size={17} /> New complaint
            </button>
          </div>
        </div>

        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          <SummaryCard label="Total complaints" value={complaints.length} icon={<FileText size={20} />} />
          <SummaryCard label="Awaiting resolution" value={openCount} icon={<Clock3 size={20} />} />
          <SummaryCard label="Resolved / closed" value={resolvedCount} icon={<CheckCircle2 size={20} />} />
        </section>

        {showForm && <form onSubmit={submitComplaint} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-lg font-bold">Submit a complaint</h2>
            <p className="mt-1 text-sm text-slate-500">Please provide clear details so the school can investigate.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Subject">
              <input required minLength={4} maxLength={150} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="field" placeholder="Brief summary of your concern" />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="field">
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="field">
                {priorities.map((priority) => <option key={priority}>{priority}</option>)}
              </select>
            </Field>
            <Field label="Student ID (optional)">
              <input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="field" placeholder="Student MongoDB ID" />
            </Field>
          </div>
          <Field label="Description">
            <textarea required minLength={10} maxLength={5000} rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" placeholder="Explain what happened, including relevant dates or details." />
          </Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button>
            <button disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-[#145337] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
              {submitting ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />} Submit complaint
            </button>
          </div>
        </form>}

        {error && <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Unable to load complaints</p><p className="mt-1">{error}</p><p className="mt-1 text-xs">Confirm the authentication adapter is connected to your existing login system.</p></div></div>}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5 sm:px-7">
            <h2 className="font-bold text-slate-900">Your complaint history</h2>
            <p className="mt-1 text-sm text-slate-500">Only complaints linked to your guardian account are shown.</p>
          </div>
          {loading ? <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#1b5e3f]" /></div> :
            complaints.length === 0 ? <div className="px-5 py-14 text-center"><FileText className="mx-auto text-slate-300" size={34} /><p className="mt-3 font-semibold">No complaints yet</p><p className="mt-1 text-sm text-slate-500">Use “New complaint” to contact the school.</p></div> :
            <div className="divide-y divide-slate-100">{complaints.map((item) => <article key={item._id} className="p-5 sm:px-7">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-[#1b5e3f]">{item.complaintNo}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(item.status)}`}>{item.status}</span></div>
                  <h3 className="mt-2 font-bold text-slate-900">{item.subject}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.category} · {item.priority} priority · {new Date(item.createdAt).toLocaleDateString()}</p>
                </div>
                {item.studentName && <span className="text-xs text-slate-500">Student: {item.studentName}</span>}
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.description}</p>
              {item.adminResponse && <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4"><p className="text-xs font-bold uppercase tracking-wide text-[#145337]">School response</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.adminResponse}</p></div>}
            </article>)}</div>}
        </section>
      </div>
      <style jsx>{`.field{width:100%;border:1px solid #cbd5e1;border-radius:12px;padding:11px 13px;font-size:14px;outline:none;background:white}.field:focus{border-color:#1b5e3f;box-shadow:0 0 0 3px rgba(27,94,63,.1)}`}</style>
    </main>
  );
}

function SummaryCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return <article className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="rounded-xl bg-[#e7f3ec] p-3 text-[#145337]">{icon}</div><div><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p></div></article>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}<div className="mt-2">{children}</div></label>;
}
