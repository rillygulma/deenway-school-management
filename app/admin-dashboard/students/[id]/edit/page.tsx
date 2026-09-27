"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Image as ImageIcon,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "react-hot-toast";

type StudentStatus = "Active" | "Pending" | "Inactive";

type StudentForm = {
  firstName: string;
  middleName: string;
  lastName: string;

  dateOfBirth: string;
  gender: "Male" | "Female";

  nationality: string;
  stateOfOrigin: string;
  address: string;

  profileImage: string;

  admissionNo: string;
  academicSession: string;
  className: string;
  previousSchool: string;

  guardianName: string;
  guardianRelationship: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianAddress: string;

  emergencyName: string;
  emergencyPhone: string;
  emergencyRelationship: string;

  medicalConditions: string;
  bloodGroup: string;
  genotype: string;

  status: StudentStatus;
};

const emptyForm: StudentForm = {
  firstName: "",
  middleName: "",
  lastName: "",

  dateOfBirth: "",
  gender: "Male",

  nationality: "Nigerian",
  stateOfOrigin: "",
  address: "",

  profileImage: "",

  admissionNo: "",
  academicSession: "",
  className: "",
  previousSchool: "",

  guardianName: "",
  guardianRelationship: "",
  guardianPhone: "",
  guardianEmail: "",
  guardianAddress: "",

  emergencyName: "",
  emergencyPhone: "",
  emergencyRelationship: "",

  medicalConditions: "",
  bloodGroup: "",
  genotype: "",

  status: "Active",
};

type StudentResponse = {
  success?: boolean;
  message?: string;
  student?: StudentForm & {
    id: string;
    fullName: string;
    createdAt: string;
  };
};

export default function EditStudentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const studentId = params?.id;

  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [loading, setLoading] = useState(() => {
    return !studentId || studentId === "undefined" ? false : true;
  });
  const [saving, setSaving] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] =
    useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!studentId || studentId === "undefined") {
      toast.error("Student ID is missing.");
      return;
    }

    let cancelled = false;

    const fetchStudent = async () => {
      try {
        setLoading(true);

        const response = await fetch(
          `/api/students/${encodeURIComponent(studentId)}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const result: StudentResponse = await response.json();

        if (!response.ok || !result.success || !result.student) {
          throw new Error(
            result.message || "Unable to load student.",
          );
        }

        const student = result.student;

        if (cancelled) return;

        setForm({
          firstName: student.firstName ?? "",
          middleName: student.middleName ?? "",
          lastName: student.lastName ?? "",

          dateOfBirth: student.dateOfBirth
            ? new Date(student.dateOfBirth)
                .toISOString()
                .slice(0, 10)
            : "",

          gender: student.gender ?? "Male",

          nationality: student.nationality ?? "",
          stateOfOrigin: student.stateOfOrigin ?? "",
          address: student.address ?? "",

          profileImage: student.profileImage ?? "",

          admissionNo: student.admissionNo ?? "",
          academicSession: student.academicSession ?? "",
          className: student.className ?? "",
          previousSchool: student.previousSchool ?? "",

          guardianName: student.guardianName ?? "",
          guardianRelationship:
            student.guardianRelationship ?? "",
          guardianPhone: student.guardianPhone ?? "",
          guardianEmail: student.guardianEmail ?? "",
          guardianAddress: student.guardianAddress ?? "",

          emergencyName: student.emergencyName ?? "",
          emergencyPhone: student.emergencyPhone ?? "",
          emergencyRelationship:
            student.emergencyRelationship ?? "",

          medicalConditions:
            student.medicalConditions ?? "",
          bloodGroup: student.bloodGroup ?? "",
          genotype: student.genotype ?? "",

          status: student.status ?? "Active",
        });
      } catch (error) {
        if (cancelled) return;

        const message =
          error instanceof Error
            ? error.message
            : "Unable to load student.";

        toast.error(message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchStudent();

    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const updateField = <K extends keyof StudentForm>(
    field: K,
    value: StudentForm[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!studentId || studentId === "undefined") {
      toast.error("Student ID is missing.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `/api/students/${encodeURIComponent(studentId)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        },
      );

      const result: StudentResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update student.",
        );
      }

      toast.success(
        result.message || "Student updated successfully.",
      );

      router.push(`/admin-dashboard/students/${studentId}`);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to update student.";

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!studentId || studentId === "undefined") {
      toast.error("Student ID is missing.");
      return;
    }

    try {
      setDeleting(true);

      const response = await fetch(
        `/api/students/${encodeURIComponent(studentId)}`,
        {
          method: "DELETE",
        },
      );

      const result: {
        success?: boolean;
        message?: string;
      } = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to delete student.",
        );
      }

      toast.success(
        result.message || "Student deleted successfully.",
      );

      router.push("/admin-dashboard/students");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to delete student.";

      toast.error(message);
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f8f7] p-6">
        <div className="mx-auto max-w-5xl">
          <div className="h-10 w-40 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-6 h-[600px] animate-pulse rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            href={
              studentId
                ? `/admin-dashboard/students/${studentId}`
                : "/admin-dashboard/students"
            }
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Back to profile
          </Link>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-7 sm:px-8 lg:py-9">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#1b5e3f]">
            Student Management
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Edit Student
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Update the student&apos;s personal, academic,
            guardian and emergency information.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <FormSection
            title="Profile Image"
            description="Update the student's Cloudinary image URL."
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#e7f3ec] text-[#145337]">
                {form.profileImage ? (
                  <Image
                    src={form.profileImage}
                    alt="Student"
                    width={96}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon size={30} />
                )}
              </div>

              <div className="flex-1">
                <label className="text-xs font-semibold text-slate-600">
                  Profile image URL
                </label>

                <input
                  type="url"
                  value={form.profileImage}
                  onChange={(event) =>
                    updateField(
                      "profileImage",
                      event.target.value,
                    )
                  }
                  placeholder="https://res.cloudinary.com/..."
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#145337] focus:ring-4 focus:ring-[#145337]/10"
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Personal Information"
            description="Basic student information."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <InputField
                label="First name"
                required
                value={form.firstName}
                onChange={(value) =>
                  updateField("firstName", value)
                }
              />

              <InputField
                label="Middle name"
                value={form.middleName}
                onChange={(value) =>
                  updateField("middleName", value)
                }
              />

              <InputField
                label="Last name"
                required
                value={form.lastName}
                onChange={(value) =>
                  updateField("lastName", value)
                }
              />

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Date of birth
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <div className="relative mt-2">
                  <CalendarDays
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="date"
                    required
                    value={form.dateOfBirth}
                    onChange={(event) =>
                      updateField(
                        "dateOfBirth",
                        event.target.value,
                      )
                    }
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#145337] focus:ring-4 focus:ring-[#145337]/10"
                  />
                </div>
              </div>

              <SelectField
                label="Gender"
                required
                value={form.gender}
                options={["Male", "Female"]}
                onChange={(value) =>
                  updateField(
                    "gender",
                    value as "Male" | "Female",
                  )
                }
              />

              <InputField
                label="Nationality"
                required
                value={form.nationality}
                onChange={(value) =>
                  updateField("nationality", value)
                }
              />

              <InputField
                label="State of origin"
                value={form.stateOfOrigin}
                onChange={(value) =>
                  updateField("stateOfOrigin", value)
                }
              />

              <div className="md:col-span-2">
                <TextAreaField
                  label="Address"
                  required
                  value={form.address}
                  onChange={(value) =>
                    updateField("address", value)
                  }
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Academic Information"
            description="Enrollment and class information."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <InputField
                label="Admission number"
                required
                value={form.admissionNo}
                onChange={(value) =>
                  updateField("admissionNo", value)
                }
              />

              <InputField
                label="Academic session"
                required
                placeholder="2026/2027"
                value={form.academicSession}
                onChange={(value) =>
                  updateField("academicSession", value)
                }
              />

              <InputField
                label="Class"
                required
                value={form.className}
                onChange={(value) =>
                  updateField("className", value)
                }
              />

              <InputField
                label="Previous school"
                value={form.previousSchool}
                onChange={(value) =>
                  updateField("previousSchool", value)
                }
              />

              <SelectField
                label="Status"
                required
                value={form.status}
                options={[
                  "Active",
                  "Pending",
                  "Inactive",
                ]}
                onChange={(value) =>
                  updateField(
                    "status",
                    value as StudentStatus,
                  )
                }
              />
            </div>
          </FormSection>

          <FormSection
            title="Guardian Information"
            description="Parent or guardian contact information."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <InputField
                label="Guardian name"
                required
                value={form.guardianName}
                onChange={(value) =>
                  updateField("guardianName", value)
                }
              />

              <InputField
                label="Relationship"
                required
                value={form.guardianRelationship}
                onChange={(value) =>
                  updateField(
                    "guardianRelationship",
                    value,
                  )
                }
              />

              <InputField
                label="Guardian phone"
                required
                value={form.guardianPhone}
                onChange={(value) =>
                  updateField("guardianPhone", value)
                }
              />

              <InputField
                label="Guardian email"
                type="email"
                value={form.guardianEmail}
                onChange={(value) =>
                  updateField("guardianEmail", value)
                }
              />

              <div className="md:col-span-2">
                <TextAreaField
                  label="Guardian address"
                  value={form.guardianAddress}
                  onChange={(value) =>
                    updateField(
                      "guardianAddress",
                      value,
                    )
                  }
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Emergency & Medical"
            description="Emergency contact and medical details."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <InputField
                label="Emergency contact name"
                value={form.emergencyName}
                onChange={(value) =>
                  updateField("emergencyName", value)
                }
              />

              <InputField
                label="Emergency phone"
                value={form.emergencyPhone}
                onChange={(value) =>
                  updateField("emergencyPhone", value)
                }
              />

              <InputField
                label="Emergency relationship"
                value={form.emergencyRelationship}
                onChange={(value) =>
                  updateField(
                    "emergencyRelationship",
                    value,
                  )
                }
              />

              <InputField
                label="Blood group"
                value={form.bloodGroup}
                onChange={(value) =>
                  updateField("bloodGroup", value)
                }
              />

              <InputField
                label="Genotype"
                value={form.genotype}
                onChange={(value) =>
                  updateField("genotype", value)
                }
              />

              <div className="md:col-span-2">
                <TextAreaField
                  label="Medical conditions"
                  value={form.medicalConditions}
                  onChange={(value) =>
                    updateField(
                      "medicalConditions",
                      value,
                    )
                  }
                />
              </div>
            </div>
          </FormSection>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              href={
                studentId
                  ? `/admin-dashboard/students/${studentId}`
                  : "/admin-dashboard/students"
              }
              className="flex items-center justify-center rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#145337] px-7 py-3 text-sm font-bold text-white hover:bg-[#0d3c27] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Save size={17} />
              )}

              {saving ? "Saving changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={21} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Delete this student?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              This action cannot be undone. The student record
              will be permanently removed.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() =>
                  setShowDeleteConfirm(false)
                }
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="border-b border-slate-100 pb-5">
        <h2 className="text-lg font-bold text-slate-900">
          {title}
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          {description}
        </p>
      </div>

      <div className="mt-6">{children}</div>
    </section>
  );
}

function InputField({
  label,
  value,
  onChange,
  required = false,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-600">
        {label}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      <input
        type={type}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-[#145337] focus:ring-4 focus:ring-[#145337]/10"
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-600">
        {label}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      <textarea
        required={required}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        rows={4}
        className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#145337] focus:ring-4 focus:ring-[#145337]/10"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-600">
        {label}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      <select
        required={required}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-[#145337] focus:ring-4 focus:ring-[#145337]/10"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}