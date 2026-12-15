"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Edit3,
  GraduationCap,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";

interface Teacher {
  id: string;

  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;

  email: string;
  phone: string;
  gender: "Male" | "Female";

  dateOfBirth: string;
  address: string;

  qualification: string;
  specialization: string;

  employeeId: string;

  employmentType:
    | "Full Time"
    | "Part Time"
    | "Contract";

  subjects: string[];
  classes: string[];

  joiningDate: string;

  status: "Active" | "Inactive";

  profileImage: string;
  profileImagePublicId: string;

  createdAt: string;
  updatedAt: string;
}

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default function TeacherProfilePage({
  params,
}: PageProps) {
  const { id } = use(params);

  const [teacher, setTeacher] =
    useState<Teacher | null>(null);

  const [loading, setLoading] = useState(true);

  const [uploading, setUploading] =
    useState(false);

  const [deleting, setDeleting] =
    useState(false);

  const [editMode, setEditMode] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [form, setForm] =
    useState<Partial<Teacher>>({});

  useEffect(() => {
    const loadTeacher = async () => {
      try {
        setLoading(true);

        const response = await fetch(
          `/api/teachers/${id}`,
          {
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ||
              "Failed to load teacher.",
          );
        }

        setTeacher(result.data);
        setForm(result.data);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load teacher.",
        );
      } finally {
        setLoading(false);
      }
    };

    void loadTeacher();
  }, [id]);

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      toast.error(
        "Only JPG, PNG and WebP images are allowed.",
      );

      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        "Profile photo must not exceed 5MB.",
      );

      event.target.value = "";
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();

      formData.append("file", file);
      formData.append("type", "teacher");

      const uploadResponse = await fetch(
        "/api/upload",
        {
          method: "POST",
          body: formData,
        },
      );

      const uploadResult =
        await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(
          uploadResult.message ||
            "Image upload failed.",
        );
      }

      const imageUrl =
        uploadResult.data.secure_url;

      const publicId =
        uploadResult.data.public_id;

      const updateResponse =
        await fetch(`/api/teachers/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...teacher,
            profileImage: imageUrl,
            profileImagePublicId: publicId,
          }),
        });

      const updateResult =
        await updateResponse.json();

      if (!updateResponse.ok) {
        throw new Error(
          updateResult.message ||
            "Failed to save profile photo.",
        );
      }

      setTeacher(updateResult.data);
      setForm(updateResult.data);

      toast.success(
        "Teacher profile photo updated.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to upload image.",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSave = async () => {
    if (!teacher) return;

    try {
      setSaving(true);

      const response = await fetch(
        `/api/teachers/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName: form.firstName,
            middleName: form.middleName || "",
            lastName: form.lastName,

            email: form.email,
            phone: form.phone,

            gender: form.gender,

            dateOfBirth:
              form.dateOfBirth,

            address: form.address,

            qualification:
              form.qualification,

            specialization:
              form.specialization || "",

            employeeId:
              form.employeeId,

            employmentType:
              form.employmentType,

            subjects:
              form.subjects || [],

            classes:
              form.classes || [],

            joiningDate:
              form.joiningDate,

            status:
              form.status,

            profileImage:
              teacher.profileImage || "",

            profileImagePublicId:
              teacher.profileImagePublicId ||
              "",
          }),
        },
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to update teacher.",
        );
      }

      setTeacher(result.data);
      setForm(result.data);
      setEditMode(false);

      toast.success(
        "Teacher updated successfully.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update teacher.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!teacher) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacher.fullName}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      const response = await fetch(
        `/api/teachers/${id}`,
        {
          method: "DELETE",
        },
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to delete teacher.",
        );
      }

      toast.success(
        "Teacher deleted successfully.",
      );

      window.location.href =
        "/admin-dashboard/teachers";
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete teacher.",
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8f7]">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#145337]" />

          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading teacher profile...
          </p>
        </div>
      </main>
    );
  }

  if (!teacher) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8f7] px-5">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <UserRound size={28} />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Teacher not found
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            The requested teacher record does not
            exist.
          </p>

          <Link
            href="/admin-dashboard/teachers"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#145337] px-5 py-3 text-sm font-bold text-white"
          >
            <ArrowLeft size={17} />
            Back to Teachers
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-20 max-w-[1400px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/admin-dashboard/teachers"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-[#145337]"
            >
              <ArrowLeft size={19} />
            </Link>

            <div>
              <p className="hidden text-xs text-slate-400 sm:block">
                Teacher Management / Profile
              </p>

              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Teacher Profile
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!editMode ? (
              <button
                type="button"
                onClick={() =>
                  setEditMode(true)
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Edit3 size={16} />
                <span className="hidden sm:inline">
                  Edit
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setForm(teacher);
                    setEditMode(false);
                  }}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600"
                >
                  <X size={16} />
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void handleSave()
                  }
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#145337] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  {saving ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  Save
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() =>
                void handleDelete()
              }
              disabled={deleting}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 text-red-500 transition hover:bg-red-50"
              title="Delete teacher"
            >
              {deleting ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Trash2 size={17} />
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] space-y-6 px-5 py-7 sm:px-8 lg:py-9">
        {/* Profile hero */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-28 bg-gradient-to-r from-[#145337] via-[#1b5e3f] to-[#26734f]" />

          <div className="-mt-14 px-6 pb-7 sm:px-8">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="relative">
                  <div className="h-28 w-28 overflow-hidden rounded-3xl border-4 border-white bg-[#e7f3ec] shadow-lg sm:h-32 sm:w-32">
                    {teacher.profileImage ? (
                      <Image
                        src={
                          teacher.profileImage
                        }
                        alt={
                          teacher.fullName
                        }
                        width={160}
                        height={160}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-[#145337]">
                        {getInitials(
                          teacher.fullName,
                        )}
                      </div>
                    )}
                  </div>

                  <label className="absolute -bottom-2 -right-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border-4 border-white bg-[#145337] text-white shadow-md">
                    {uploading ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <ImagePlus size={17} />
                    )}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={
                        handleImageUpload
                      }
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold text-slate-900">
                      {teacher.fullName}
                    </h2>

                    <StatusBadge
                      status={teacher.status}
                    />
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    {teacher.employeeId}
                  </p>

                  <p className="mt-1 text-sm font-medium text-[#145337]">
                    {teacher.qualification}
                    {teacher.specialization
                      ? ` • ${teacher.specialization}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:flex">
                <MiniStat
                  icon={<BookIcon />}
                  label="Subjects"
                  value={
                    teacher.subjects
                      ?.length ?? 0
                  }
                />

                <MiniStat
                  icon={<Users size={17} />}
                  label="Classes"
                  value={
                    teacher.classes?.length ??
                    0
                  }
                />
              </div>
            </div>
          </div>
        </section>

        {/* Main content */}
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Personal information */}
            <ProfileSection
              title="Personal Information"
              icon={<UserRound size={18} />}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <InfoItem
                  label="First Name"
                  value={
                    editMode ? (
                      <EditableInput
                        value={
                          form.firstName ??
                          ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            firstName: value,
                          })
                        }
                      />
                    ) : (
                      teacher.firstName
                    )
                  }
                />

                <InfoItem
                  label="Middle Name"
                  value={
                    editMode ? (
                      <EditableInput
                        value={
                          form.middleName ??
                          ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            middleName:
                              value,
                          })
                        }
                      />
                    ) : (
                      teacher.middleName ||
                      "—"
                    )
                  }
                />

                <InfoItem
                  label="Last Name"
                  value={
                    editMode ? (
                      <EditableInput
                        value={
                          form.lastName ?? ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            lastName: value,
                          })
                        }
                      />
                    ) : (
                      teacher.lastName
                    )
                  }
                />

                <InfoItem
                  label="Gender"
                  value={
                    editMode ? (
                      <select
                        value={
                          form.gender ??
                          "Male"
                        }
                        onChange={(event) =>
                          setForm({
                            ...form,
                            gender:
                              event.target
                                .value as
                                | "Male"
                                | "Female",
                          })
                        }
                        className={inputClass}
                      >
                        <option value="Male">
                          Male
                        </option>
                        <option value="Female">
                          Female
                        </option>
                      </select>
                    ) : (
                      teacher.gender
                    )
                  }
                />

                <InfoItem
                  label="Date of Birth"
                  value={formatDate(
                    teacher.dateOfBirth,
                  )}
                />

                <InfoItem
                  label="Joining Date"
                  value={formatDate(
                    teacher.joiningDate,
                  )}
                />
              </div>
            </ProfileSection>

            {/* Contact */}
            <ProfileSection
              title="Contact Information"
              icon={<Phone size={18} />}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <InfoItem
                  label="Email"
                  icon={<Mail size={15} />}
                  value={
                    editMode ? (
                      <EditableInput
                        type="email"
                        value={
                          form.email ?? ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            email: value,
                          })
                        }
                      />
                    ) : (
                      <a
                        href={`mailto:${teacher.email}`}
                        className="font-medium text-[#145337] hover:underline"
                      >
                        {teacher.email}
                      </a>
                    )
                  }
                />

                <InfoItem
                  label="Phone"
                  icon={<Phone size={15} />}
                  value={
                    editMode ? (
                      <EditableInput
                        value={
                          form.phone ?? ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            phone: value,
                          })
                        }
                      />
                    ) : (
                      <a
                        href={`tel:${teacher.phone}`}
                        className="font-medium text-[#145337] hover:underline"
                      >
                        {teacher.phone}
                      </a>
                    )
                  }
                />

                <div className="sm:col-span-2">
                  <InfoItem
                    label="Address"
                    icon={
                      <MapPin size={15} />
                    }
                    value={
                      editMode ? (
                        <textarea
                          value={
                            form.address ?? ""
                          }
                          onChange={(event) =>
                            setForm({
                              ...form,
                              address:
                                event.target
                                  .value,
                            })
                          }
                          rows={3}
                          className={`${inputClass} h-auto py-3`}
                        />
                      ) : (
                        teacher.address
                      )
                    }
                  />
                </div>
              </div>
            </ProfileSection>

            {/* Professional */}
            <ProfileSection
              title="Professional Information"
              icon={
                <BriefcaseBusiness
                  size={18}
                />
              }
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <InfoItem
                  label="Qualification"
                  value={
                    editMode ? (
                      <EditableInput
                        value={
                          form.qualification ??
                          ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            qualification:
                              value,
                          })
                        }
                      />
                    ) : (
                      teacher.qualification
                    )
                  }
                />

                <InfoItem
                  label="Specialization"
                  value={
                    editMode ? (
                      <EditableInput
                        value={
                          form.specialization ??
                          ""
                        }
                        onChange={(value) =>
                          setForm({
                            ...form,
                            specialization:
                              value,
                          })
                        }
                      />
                    ) : (
                      teacher.specialization ||
                      "Not specified"
                    )
                  }
                />

                <InfoItem
                  label="Employee ID"
                  value={teacher.employeeId}
                />

                <InfoItem
                  label="Employment Type"
                  value={
                    editMode ? (
                      <select
                        value={
                          form.employmentType ??
                          "Full Time"
                        }
                        onChange={(event) =>
                          setForm({
                            ...form,
                            employmentType:
                              event.target
                                .value as
                                | "Full Time"
                                | "Part Time"
                                | "Contract",
                          })
                        }
                        className={inputClass}
                      >
                        <option>
                          Full Time
                        </option>
                        <option>
                          Part Time
                        </option>
                        <option>
                          Contract
                        </option>
                      </select>
                    ) : (
                      teacher.employmentType
                    )
                  }
                />
              </div>
            </ProfileSection>

            {/* Subjects */}
            <ProfileSection
              title="Subjects & Classes"
              icon={
                <GraduationCap size={18} />
              }
            >
              <div className="space-y-6">
                <TagGroup
                  title="Assigned Subjects"
                  items={
                    teacher.subjects
                  }
                  empty="No subjects assigned."
                />

                <TagGroup
                  title="Assigned Classes"
                  items={
                    teacher.classes
                  }
                  empty="No classes assigned."
                />
              </div>
            </ProfileSection>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">
                Employment Summary
              </h3>

              <div className="mt-5 space-y-4">
                <SummaryRow
                  icon={
                    <BriefcaseBusiness
                      size={16}
                    />
                  }
                  label="Employment"
                  value={
                    teacher.employmentType
                  }
                />

                <SummaryRow
                  icon={
                    <CalendarDays size={16} />
                  }
                  label="Joined"
                  value={formatDate(
                    teacher.joiningDate,
                  )}
                />

                <SummaryRow
                  icon={
                    <CheckCircle2 size={16} />
                  }
                  label="Status"
                  value={
                    teacher.status
                  }
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">
                Account Information
              </h3>

              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <p className="text-xs text-slate-400">
                    Created
                  </p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDateTime(
                      teacher.createdAt,
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Last Updated
                  </p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDateTime(
                      teacher.updatedAt,
                    )}
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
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
      <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f3ec] text-[#145337]">
          {icon}
        </div>

        <h3 className="font-bold text-slate-900">
          {title}
        </h3>
      </div>

      {children}
    </section>
  );
}

function InfoItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {icon}
        {label}
      </p>

      <div className="text-sm text-slate-700">
        {value}
      </div>
    </div>
  );
}

function EditableInput({
  value,
  onChange,
  type = "text",
}: {
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(event) =>
        onChange(event.target.value)
      }
      className={inputClass}
    />
  );
}

function TagGroup({
  title,
  items,
  empty,
}: {
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-slate-700">
        {title}
      </p>

      {items.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <span
              key={item}
              className="rounded-lg bg-[#e7f3ec] px-3 py-1.5 text-xs font-semibold text-[#145337]"
            >
              {item}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">
          {empty}
        </p>
      )}
    </div>
  );
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs text-slate-400">
          {label}
        </p>

        <p className="truncate text-sm font-semibold text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
}

function MiniStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-center gap-2 text-[#145337]">
        {icon}
        <span className="text-lg font-bold text-slate-900">
          {value}
        </span>
      </div>

      <p className="mt-1 text-xs text-slate-400">
        {label}
      </p>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: "Active" | "Inactive";
}) {
  const active = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-slate-400"
        }`}
      />

      {status}
    </span>
  );
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-NG",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ).format(date);
}

function formatDateTime(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-NG",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    },
  ).format(date);
}

function BookIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#145337] focus:ring-2 focus:ring-[#145337]/10";