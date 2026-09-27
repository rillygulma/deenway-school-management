"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Edit3,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "react-hot-toast";

type StudentStatus = "Active" | "Pending" | "Inactive";

type Student = {
  id: string;

  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;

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
  createdAt: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  student?: Student;
};

export default function StudentProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const studentId = params?.id;
  const hasValidStudentId = Boolean(studentId) && studentId !== "undefined";

  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] =
    useState(false);

  useEffect(() => {
    if (!hasValidStudentId) {
      toast.error("Student ID is missing.");
      return;
    }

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

        const result: ApiResponse = await response.json();

        if (!response.ok || !result.success || !result.student) {
          throw new Error(
            result.message || "Unable to load student profile.",
          );
        }

        setStudent(result.student);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load student profile.";

        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    void fetchStudent();
  }, [studentId]);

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

  if (loading && hasValidStudentId) {
    return (
      <main className="min-h-screen bg-[#f6f8f7] p-6">
        <div className="mx-auto max-w-5xl animate-pulse">
          <div className="h-10 w-40 rounded-lg bg-slate-200" />
          <div className="mt-6 h-48 rounded-2xl bg-white" />
          <div className="mt-5 h-72 rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  if (!student) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8f7] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <UserRound size={25} />
          </div>

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Student not found
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            The student record could not be loaded.
          </p>

          <Link
            href="/admin-dashboard/students"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#145337] px-5 py-3 text-sm font-bold text-white"
          >
            <ArrowLeft size={17} />
            Back to students
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link
            href="/admin-dashboard/students"
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Students
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={`/admin-dashboard/students/${student.id}/edit`}
              className="flex items-center gap-2 rounded-xl bg-[#145337] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0d3c27]"
            >
              <Edit3 size={16} />
              Edit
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
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:py-9">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#e7f3ec] text-2xl font-bold text-[#145337]">
              {student.profileImage ? (
                <Image
                  src={student.profileImage}
                  alt={student.fullName}
                  width={96}
                  height={96}
                  className="h-full w-full object-cover"
                />
              ) : (
                student.fullName
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((name) => name[0])
                  .join("")
                  .toUpperCase()
              )}
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#1b5e3f]">
                Student Profile
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                {student.fullName}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                <span>{student.admissionNo}</span>
                <span>•</span>
                <span>{student.className}</span>
                <span>•</span>
                <span>{student.academicSession}</span>
              </div>

              <span className="mt-4 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {student.status}
              </span>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <ProfileSection
            title="Personal Information"
            icon={<UserRound size={18} />}
          >
            <ProfileItem
              label="First name"
              value={student.firstName}
            />
            <ProfileItem
              label="Middle name"
              value={student.middleName || "—"}
            />
            <ProfileItem
              label="Last name"
              value={student.lastName}
            />
            <ProfileItem
              label="Date of birth"
              value={formatDate(student.dateOfBirth)}
              icon={<CalendarDays size={15} />}
            />
            <ProfileItem
              label="Gender"
              value={student.gender}
            />
            <ProfileItem
              label="Nationality"
              value={student.nationality}
            />
            <ProfileItem
              label="State of origin"
              value={student.stateOfOrigin || "—"}
            />
            <ProfileItem
              label="Address"
              value={student.address}
              icon={<MapPin size={15} />}
            />
          </ProfileSection>

          <ProfileSection
            title="Academic Information"
            icon={<GraduationCap size={18} />}
          >
            <ProfileItem
              label="Admission number"
              value={student.admissionNo}
            />
            <ProfileItem
              label="Academic session"
              value={student.academicSession}
            />
            <ProfileItem
              label="Class"
              value={student.className}
            />
            <ProfileItem
              label="Previous school"
              value={student.previousSchool || "—"}
            />
          </ProfileSection>

          <ProfileSection
            title="Guardian Information"
            icon={<Users size={18} />}
          >
            <ProfileItem
              label="Guardian name"
              value={student.guardianName}
            />
            <ProfileItem
              label="Relationship"
              value={student.guardianRelationship}
            />
            <ProfileItem
              label="Phone"
              value={student.guardianPhone}
              icon={<Phone size={15} />}
            />
            <ProfileItem
              label="Email"
              value={student.guardianEmail || "—"}
              icon={<Mail size={15} />}
            />
            <ProfileItem
              label="Address"
              value={student.guardianAddress || "—"}
              icon={<MapPin size={15} />}
            />
          </ProfileSection>

          <ProfileSection
            title="Emergency & Medical"
            icon={<UserRound size={18} />}
          >
            <ProfileItem
              label="Emergency contact"
              value={student.emergencyName || "—"}
            />
            <ProfileItem
              label="Emergency phone"
              value={student.emergencyPhone || "—"}
              icon={<Phone size={15} />}
            />
            <ProfileItem
              label="Relationship"
              value={student.emergencyRelationship || "—"}
            />
            <ProfileItem
              label="Medical conditions"
              value={student.medicalConditions || "—"}
            />
            <ProfileItem
              label="Blood group"
              value={student.bloodGroup || "—"}
            />
            <ProfileItem
              label="Genotype"
              value={student.genotype || "—"}
            />
          </ProfileSection>
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={21} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Delete student?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              This will permanently delete{" "}
              <strong>{student.fullName}</strong> and their
              student record.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Student"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function ProfileSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
        <span className="text-[#145337]">{icon}</span>
        <h2 className="font-bold text-slate-900">{title}</h2>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

function ProfileItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-[11px] font-medium text-slate-400">
        {label}
      </p>

      <p className="mt-1 flex items-start gap-1.5 break-words text-sm font-semibold text-slate-700">
        {icon && (
          <span className="mt-0.5 shrink-0 text-slate-400">
            {icon}
          </span>
        )}
        {value}
      </p>
    </div>
  );
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}