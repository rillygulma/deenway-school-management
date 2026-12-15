"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Eye,
  GraduationCap,
  ImagePlus,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "react-hot-toast";

type TeacherStatus = "Active" | "Inactive";
type Gender = "Male" | "Female";
type EmploymentType = "Full Time" | "Part Time" | "Contract";

interface Teacher {
  id: string;
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  dateOfBirth: string;
  address: string;
  qualification: string;
  specialization: string;
  employeeId: string;
  employmentType: EmploymentType;
  subjects: string[];
  classes: string[];
  joiningDate: string;
  status: TeacherStatus;
  profileImage: string;
  profileImagePublicId: string;
  createdAt: string;
  updatedAt: string;
}

interface TeacherFormData {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: Gender;
  dateOfBirth: string;
  address: string;
  qualification: string;
  specialization: string;
  employeeId: string;
  employmentType: EmploymentType;
  subjects: string;
  classes: string;
  joiningDate: string;
  status: TeacherStatus;
  profileImage: string;
  profileImagePublicId: string;
}

const initialForm: TeacherFormData = {
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  gender: "Male",
  dateOfBirth: "",
  address: "",
  qualification: "",
  specialization: "",
  employeeId: "",
  employmentType: "Full Time",
  subjects: "",
  classes: "",
  joiningDate: "",
  status: "Active",
  profileImage: "",
  profileImagePublicId: "",
};

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | TeacherStatus>(
    "All",
  );

  const [showModal, setShowModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [formData, setFormData] = useState<TeacherFormData>(initialForm);

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchTeachers = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (statusFilter !== "All") {
        params.set("status", statusFilter);
      }

      const response = await fetch(`/api/teachers?${params.toString()}`, {
        cache: "no-store",
      });

      const result = (await response.json()) as {
        success?: boolean;
        data?: Teacher[];
        message?: string;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch teachers.");
      }

      setTeachers(result.data ?? []);
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load teachers.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchTeachers();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchTeachers]);

  const stats = useMemo(() => {
    const active = teachers.filter(
      (teacher) => teacher.status === "Active",
    ).length;

    const inactive = teachers.filter(
      (teacher) => teacher.status === "Inactive",
    ).length;

    const fullTime = teachers.filter(
      (teacher) => teacher.employmentType === "Full Time",
    ).length;

    return {
      total: teachers.length,
      active,
      inactive,
      fullTime,
    };
  }, [teachers]);

  const openAddModal = () => {
    setEditingTeacher(null);
    setFormData(initialForm);
    setShowModal(true);
  };

  const openEditModal = (teacher: Teacher) => {
    setEditingTeacher(teacher);

    setFormData({
      firstName: teacher.firstName,
      middleName: teacher.middleName,
      lastName: teacher.lastName,
      email: teacher.email,
      phone: teacher.phone,
      gender: teacher.gender,
      dateOfBirth: toDateInputValue(teacher.dateOfBirth),
      address: teacher.address ?? "",
      qualification: teacher.qualification,
      specialization: teacher.specialization,
      employeeId: teacher.employeeId,
      employmentType: teacher.employmentType,
      subjects: teacher.subjects.join(", "),
      classes: teacher.classes.join(", "),
      joiningDate: toDateInputValue(teacher.joiningDate),
      status: teacher.status,
      profileImage: teacher.profileImage ?? "",
      profileImagePublicId: teacher.profileImagePublicId ?? "",
    });

    setShowModal(true);
    setOpenMenu(null);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingTeacher(null);
    setFormData(initialForm);
  };

  const handleChange = (
    field: keyof TeacherFormData,
    value: string,
  ) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleImageUpload = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile photo must not exceed 5MB.");
      return;
    }

    try {
      setUploadingImage(true);

      const uploadData = new FormData();
      uploadData.append("file", file);
      uploadData.append("type", "teacher");

      const response = await fetch("/api/upload/teacher", {
        method: "POST",
        body: uploadData,
      });

      const result = (await response.json()) as {
        success?: boolean;
        data?: {
          secure_url?: string;
          public_id?: string;
        };
        message?: string;
      };

      if (!response.ok || !result.success || !result.data?.secure_url) {
        throw new Error(result.message || "Profile photo upload failed.");
      }

      setFormData((current) => ({
        ...current,
        profileImage: result.data?.secure_url ?? "",
        profileImagePublicId: result.data?.public_id ?? "",
      }));

      toast.success("Profile photo uploaded successfully.");
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Profile photo upload failed.",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setSaving(true);

      const payload = {
        ...formData,
        subjects: formData.subjects
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        classes: formData.classes
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };

      const url = editingTeacher
        ? `/api/teachers/${editingTeacher.id}`
        : "/api/teachers";

      const method = editingTeacher ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save teacher.");
      }

      toast.success(
        editingTeacher
          ? "Teacher updated successfully."
          : "Teacher added successfully.",
      );

      closeModal();
      await fetchTeachers();
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (teacher: Teacher) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacher.fullName}?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(teacher.id);

      const response = await fetch(`/api/teachers/${teacher.id}`, {
        method: "DELETE",
      });

      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete teacher.");
      }

      toast.success("Teacher deleted successfully.");

      setOpenMenu(null);
      await fetchTeachers();
    } catch (error) {
      console.error(error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete teacher.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9f8] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
              <Link
                href="/admin-dashboard"
                className="transition hover:text-[#1b5e3f]"
              >
                Dashboard
              </Link>

              <span>/</span>

              <span className="text-gray-700">Teachers</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Teacher Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage teacher profiles, assignments, subjects and employment
              information.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145337]"
          >
            <Plus className="h-4 w-4" />
            Add Teacher
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Teachers"
            value={stats.total}
            icon={<Users className="h-5 w-5" />}
            description="Registered teachers"
          />

          <StatCard
            title="Active Teachers"
            value={stats.active}
            icon={<CheckCircle2 className="h-5 w-5" />}
            description="Currently active"
          />

          <StatCard
            title="Inactive Teachers"
            value={stats.inactive}
            icon={<XCircle className="h-5 w-5" />}
            description="Inactive profiles"
          />

          <StatCard
            title="Full Time"
            value={stats.fullTime}
            icon={<BriefcaseBusiness className="h-5 w-5" />}
            description="Full-time employees"
          />
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, email or employee ID..."
                className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-10 text-sm outline-none transition focus:border-[#1b5e3f] focus:bg-white focus:ring-2 focus:ring-[#1b5e3f]/10"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="relative w-full lg:w-48">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as "All" | TeacherStatus,
                  )
                }
                className="h-11 w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 pr-10 text-sm font-medium text-gray-700 outline-none transition focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Teacher
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Employee ID
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Contact
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Qualification
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Employment
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Status
                  </th>

                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <LoadingRows />
                ) : teachers.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState
                        search={search}
                        onAdd={openAddModal}
                      />
                    </td>
                  </tr>
                ) : (
                  teachers.map((teacher) => (
                    <tr
                      key={teacher.id}
                      className="transition hover:bg-gray-50/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={teacher.fullName} image={teacher.profileImage} />

                          <div>
                            <p className="font-semibold text-gray-900">
                              {teacher.fullName}
                            </p>

                            <p className="text-xs text-gray-500">
                              {teacher.specialization ||
                                "General Teacher"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700">
                          {teacher.employeeId}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Mail className="h-3.5 w-3.5" />
                            {teacher.email}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Phone className="h-3.5 w-3.5" />
                            {teacher.phone}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-800">
                          {teacher.qualification}
                        </p>

                        {teacher.subjects.length > 0 && (
                          <p className="mt-1 max-w-[180px] truncate text-xs text-gray-500">
                            {teacher.subjects.join(", ")}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-800">
                          {teacher.employmentType}
                        </p>

                        {teacher.classes.length > 0 && (
                          <p className="mt-1 text-xs text-gray-500">
                            {teacher.classes.length} class
                            {teacher.classes.length !== 1 ? "es" : ""}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={teacher.status} />
                      </td>

                      <td className="px-6 py-4">
                        <div className="relative flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenu(
                                openMenu === teacher.id
                                  ? null
                                  : teacher.id,
                              )
                            }
                            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                          >
                            <MoreHorizontal className="h-5 w-5" />
                          </button>

                          {openMenu === teacher.id && (
                            <ActionMenu
                              teacher={teacher}
                              deletingId={deletingId}
                              onEdit={openEditModal}
                              onDelete={handleDelete}
                              onClose={() => setOpenMenu(null)}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && teachers.length > 0 && (
            <div className="border-t border-gray-100 px-6 py-4">
              <p className="text-sm text-gray-500">
                Showing{" "}
                <span className="font-semibold text-gray-800">
                  {teachers.length}
                </span>{" "}
                teacher{teachers.length !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </div>

        {/* Mobile Cards */}
        <div className="space-y-3 lg:hidden">
          {loading ? (
            <MobileLoading />
          ) : teachers.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white">
              <EmptyState
                search={search}
                onAdd={openAddModal}
              />
            </div>
          ) : (
            teachers.map((teacher) => (
              <div
                key={teacher.id}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={teacher.fullName} image={teacher.profileImage} />

                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-gray-900">
                        {teacher.fullName}
                      </h3>

                      <p className="truncate text-xs text-gray-500">
                        {teacher.employeeId}
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenu(
                          openMenu === teacher.id
                            ? null
                            : teacher.id,
                        )
                      }
                      className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>

                    {openMenu === teacher.id && (
                      <ActionMenu
                        teacher={teacher}
                        deletingId={deletingId}
                        onEdit={openEditModal}
                        onDelete={handleDelete}
                        onClose={() => setOpenMenu(null)}
                      />
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4">
                  <InfoItem
                    icon={<Mail className="h-4 w-4" />}
                    label="Email"
                    value={teacher.email}
                  />

                  <InfoItem
                    icon={<Phone className="h-4 w-4" />}
                    label="Phone"
                    value={teacher.phone}
                  />

                  <InfoItem
                    icon={<GraduationCap className="h-4 w-4" />}
                    label="Qualification"
                    value={teacher.qualification}
                  />

                  <InfoItem
                    icon={<BriefcaseBusiness className="h-4 w-4" />}
                    label="Employment"
                    value={teacher.employmentType}
                  />
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <StatusBadge status={teacher.status} />

                  {teacher.subjects.length > 0 && (
                    <span className="text-xs text-gray-500">
                      {teacher.subjects.length} subject
                      {teacher.subjects.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingTeacher
                    ? "Edit Teacher"
                    : "Add New Teacher"}
                </h2>

                <p className="mt-0.5 text-xs text-gray-500">
                  {editingTeacher
                    ? "Update teacher information."
                    : "Create a new teacher profile."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[calc(92vh-80px)] overflow-y-auto"
            >
              <div className="space-y-7 p-5 sm:p-6">
                {/* Personal Information */}
                <FormSection
                  title="Personal Information"
                  icon={<UserRound className="h-4 w-4" />}
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <InputField
                      label="First Name"
                      required
                      value={formData.firstName}
                      onChange={(value) =>
                        handleChange("firstName", value)
                      }
                    />

                    <InputField
                      label="Middle Name"
                      value={formData.middleName}
                      onChange={(value) =>
                        handleChange("middleName", value)
                      }
                    />

                    <InputField
                      label="Last Name"
                      required
                      value={formData.lastName}
                      onChange={(value) =>
                        handleChange("lastName", value)
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <InputField
                      label="Email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(value) =>
                        handleChange("email", value)
                      }
                    />

                    <InputField
                      label="Phone"
                      required
                      value={formData.phone}
                      onChange={(value) =>
                        handleChange("phone", value)
                      }
                    />

                    <SelectField
                      label="Gender"
                      value={formData.gender}
                      onChange={(value) =>
                        handleChange("gender", value)
                      }
                      options={["Male", "Female"]}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Date of Birth"
                      type="date"
                      required
                      value={formData.dateOfBirth}
                      onChange={(value) =>
                        handleChange("dateOfBirth", value)
                      }
                    />

                    <InputField
                      label="Address"
                      required
                      value={formData.address}
                      onChange={(value) =>
                        handleChange("address", value)
                      }
                    />
                  </div>
                </FormSection>

                {/* Profile Photo */}
                <FormSection
                  title="Profile Photo"
                  icon={<ImagePlus className="h-4 w-4" />}
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
                      {formData.profileImage ? (
                        <Image
                          src={formData.profileImage}
                          alt="Teacher profile preview"
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-gray-400">
                          <UserRound className="h-9 w-9" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-[#1b5e3f] hover:bg-gray-50">
                        {uploadingImage ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ImagePlus className="h-4 w-4" />
                        )}
                        {uploadingImage ? "Uploading..." : "Upload Profile Photo"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={uploadingImage || saving}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void handleImageUpload(file);
                            event.target.value = "";
                          }}
                        />
                      </label>

                      <p className="mt-2 text-xs text-gray-400">
                        JPG, PNG or WebP. Maximum file size: 5MB.
                      </p>

                      {formData.profileImage && (
                        <button
                          type="button"
                          disabled={uploadingImage || saving}
                          onClick={() =>
                            setFormData((current) => ({
                              ...current,
                              profileImage: "",
                              profileImagePublicId: "",
                            }))
                          }
                          className="mt-2 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                        >
                          Remove photo
                        </button>
                      )}
                    </div>
                  </div>
                </FormSection>

                {/* Professional Information */}
                <FormSection
                  title="Professional Information"
                  icon={<GraduationCap className="h-4 w-4" />}
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Qualification"
                      placeholder="e.g. B.Ed Mathematics"
                      required
                      value={formData.qualification}
                      onChange={(value) =>
                        handleChange("qualification", value)
                      }
                    />

                    <InputField
                      label="Specialization"
                      placeholder="e.g. Mathematics"
                      value={formData.specialization}
                      onChange={(value) =>
                        handleChange("specialization", value)
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Employee ID"
                      placeholder="Leave empty to generate automatically"
                      value={formData.employeeId}
                      onChange={(value) =>
                        handleChange("employeeId", value)
                      }
                    />

                    <SelectField
                      label="Employment Type"
                      value={formData.employmentType}
                      onChange={(value) =>
                        handleChange("employmentType", value)
                      }
                      options={[
                        "Full Time",
                        "Part Time",
                        "Contract",
                      ]}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Joining Date"
                      type="date"
                      required
                      value={formData.joiningDate}
                      onChange={(value) =>
                        handleChange("joiningDate", value)
                      }
                    />

                    <SelectField
                      label="Status"
                      value={formData.status}
                      onChange={(value) =>
                        handleChange("status", value)
                      }
                      options={["Active", "Inactive"]}
                    />
                  </div>
                </FormSection>

                {/* Assignment */}
                <FormSection
                  title="Teaching Assignment"
                  icon={<CalendarDays className="h-4 w-4" />}
                >
                  <InputField
                    label="Subjects"
                    placeholder="Mathematics, Physics, Further Mathematics"
                    hint="Separate multiple subjects with commas."
                    value={formData.subjects}
                    onChange={(value) =>
                      handleChange("subjects", value)
                    }
                  />

                  <InputField
                    label="Classes"
                    placeholder="JSS 1A, JSS 2A, SS 1 Science"
                    hint="Separate multiple classes with commas."
                    value={formData.classes}
                    onChange={(value) =>
                      handleChange("classes", value)
                    }
                  />
                </FormSection>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-gray-200 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#145337] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}

                  {saving
                    ? "Saving..."
                    : editingTeacher
                      ? "Update Teacher"
                      : "Add Teacher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Components                                                                  */
/* -------------------------------------------------------------------------- */

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {value.toLocaleString()}
          </p>

          <p className="mt-1 text-xs text-gray-400">{description}</p>
        </div>

        <div className="rounded-xl bg-[#1b5e3f]/10 p-3 text-[#1b5e3f]">
          {icon}
        </div>
      </div>
    </div>
  );
}

function Avatar({ name, image }: { name: string; image?: string }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1b5e3f]/10 text-sm font-bold text-[#1b5e3f]">
      {image ? (
        <Image
          src={image}
          alt={name}
          fill
          sizes="44px"
          className="object-cover"
        />
      ) : (
        initials || <UserRound className="h-5 w-5" />
      )}
    </div>
  );
}

function toDateInputValue(value: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}

function StatusBadge({ status }: { status: TeacherStatus }) {
  const active = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-gray-100 text-gray-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-gray-400"
        }`}
      />

      {status}
    </span>
  );
}

function ActionMenu({
  teacher,
  deletingId,
  onEdit,
  onDelete,
  onClose,
}: {
  teacher: Teacher;
  deletingId: string | null;
  onEdit: (teacher: Teacher) => void;
  onDelete: (teacher: Teacher) => Promise<void>;
  onClose: () => void;
}) {
  return (
    <div className="absolute right-0 top-10 z-30 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl">
      <Link
        href={`/admin-dashboard/teachers/${teacher.id}`}
        onClick={onClose}
        className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50"
      >
        <Eye className="h-4 w-4" />
        View Profile
      </Link>

      <button
        type="button"
        onClick={() => onEdit(teacher)}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition hover:bg-gray-50"
      >
        <Pencil className="h-4 w-4" />
        Edit Teacher
      </button>

      <button
        type="button"
        onClick={() => void onDelete(teacher)}
        disabled={deletingId === teacher.id}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
      >
        {deletingId === teacher.id ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}

        Delete Teacher
      </button>
    </div>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center gap-1.5 text-gray-400">
        {icon}

        <span className="text-[10px] font-semibold uppercase tracking-wider">
          {label}
        </span>
      </div>

      <p className="truncate text-xs font-medium text-gray-700">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function FormSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
        <div className="rounded-lg bg-[#1b5e3f]/10 p-2 text-[#1b5e3f]">
          {icon}
        </div>

        <h3 className="text-sm font-bold text-gray-900">{title}</h3>
      </div>

      <div className="space-y-4">{children}</div>
    </section>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-gray-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10"
      />

      {hint && (
        <span className="mt-1 block text-[11px] text-gray-400">
          {hint}
        </span>
      )}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-gray-700">
        {label}
      </span>

      <div className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full appearance-none rounded-xl border border-gray-200 bg-white px-3.5 pr-10 text-sm text-gray-800 outline-none transition focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/10"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      </div>
    </label>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={index} className="animate-pulse">
          <td className="px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-gray-200" />
              <div className="space-y-2">
                <div className="h-3 w-32 rounded bg-gray-200" />
                <div className="h-2.5 w-20 rounded bg-gray-100" />
              </div>
            </div>
          </td>

          <td className="px-6 py-5">
            <div className="h-6 w-20 rounded bg-gray-100" />
          </td>

          <td className="px-6 py-5">
            <div className="space-y-2">
              <div className="h-3 w-40 rounded bg-gray-100" />
              <div className="h-3 w-24 rounded bg-gray-100" />
            </div>
          </td>

          <td className="px-6 py-5">
            <div className="h-3 w-28 rounded bg-gray-100" />
          </td>

          <td className="px-6 py-5">
            <div className="h-3 w-24 rounded bg-gray-100" />
          </td>

          <td className="px-6 py-5">
            <div className="h-6 w-16 rounded-full bg-gray-100" />
          </td>

          <td className="px-6 py-5">
            <div className="ml-auto h-8 w-8 rounded bg-gray-100" />
          </td>
        </tr>
      ))}
    </>
  );
}

function MobileLoading() {
  return (
    <>
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4"
        >
          <div className="flex gap-3">
            <div className="h-11 w-11 rounded-full bg-gray-200" />

            <div className="flex-1 space-y-2">
              <div className="h-3 w-32 rounded bg-gray-200" />
              <div className="h-2.5 w-20 rounded bg-gray-100" />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="h-10 rounded bg-gray-100" />
            <div className="h-10 rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </>
  );
}

function EmptyState({
  search,
  onAdd,
}: {
  search: string;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1b5e3f]/10 text-[#1b5e3f]">
        <Users className="h-7 w-7" />
      </div>

      <h3 className="text-base font-bold text-gray-900">
        {search ? "No teachers found" : "No teachers yet"}
      </h3>

      <p className="mt-1 max-w-sm text-sm text-gray-500">
        {search
          ? "Try adjusting your search or status filter."
          : "Add your first teacher to start managing the teaching staff."}
      </p>

      {!search && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1b5e3f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#145337]"
        >
          <Plus className="h-4 w-4" />
          Add Teacher
        </button>
      )}
    </div>
  );
}