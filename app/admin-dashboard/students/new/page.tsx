

"use client";

import Link from "next/link";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";

import {

  ArrowLeft,

  ArrowRight,

  CalendarDays,

  CheckCircle2,

  ChevronDown,

  FileText,

  GraduationCap,

  ImagePlus,

  Lock,

  Mail,

  MapPin,

  Phone,

  ShieldCheck,

  UserRound,

  Users,

  X,

} from "lucide-react";

import { toast } from "react-hot-toast";

type FormData = {

  firstName: string;

  middleName: string;

  lastName: string;

  dateOfBirth: string;

  gender: string;

  nationality: string;

  stateOfOrigin: string;

  address: string;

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

};

type AcademicSession = {
  id?: string;
  _id?: string;
  name: string;
  startDate?: string;
  endDate?: string;
  status?: "Active" | "Inactive" | "Completed";
  isCurrent?: boolean;
};

type AcademicSessionsResponse = {
  success?: boolean;
  count?: number;
  data?: AcademicSession[];
  message?: string;
  error?: string;
};

const initialFormData: FormData = {

  firstName: "",

  middleName: "",

  lastName: "",

  dateOfBirth: "",

  gender: "",

  nationality: "Nigerian",

  stateOfOrigin: "Kebbi",

  address: "",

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

};

const classOptions = [

  "Creche 1",

  "Creche 2",

  "Nursery 1",

  "Nursery 2",

  "Nursery 3",

  "Primary 1",

  "Primary 2",

  "Primary 3",

  "Primary 4",

  "Primary 5",

  "Primary 6",

  "JSS 1",

  "JSS 2",

  "JSS 3",

  "SS 1",

  "SS 2",

  "SS 3",

];

export default function NewStudentPage() {

  const [formData, setFormData] = useState<FormData>(initialFormData);

  const [profileImage, setProfileImage] = useState("");

  const [imageName, setImageName] = useState("");

  const [loading, setLoading] = useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);

  const [completed, setCompleted] = useState(false);

  const [academicSessions, setAcademicSessions] = useState<AcademicSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchAcademicSessions = async () => {
      try {
        setLoadingSessions(true);

        const response = await fetch("/api/academic-sessions", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const result: AcademicSessionsResponse = await response.json();

        if (!response.ok || !Array.isArray(result.data)) {
          throw new Error(
            result.message ||
              result.error ||
              "Failed to load academic sessions.",
          );
        }

        const sessions = result.data;
        setAcademicSessions(sessions);

        const currentSession =
          sessions.find((session) => session.isCurrent) ?? sessions[0];

        setFormData((current) => ({
          ...current,
          academicSession: currentSession?.name ?? "",
        }));
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to load academic sessions.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingSessions(false);
        }
      }
    };

    void fetchAcademicSessions();

    return () => controller.abort();
  }, []);

  const handleChange = (

    event: ChangeEvent<

      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

    >,

  ) => {

    const { name, value } = event.target;

    setFormData((current) => ({

      ...current,

      [name]: value,

    }));

  };

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {

    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {

      toast.error("Please upload a JPG, PNG, or WebP image.");

      event.target.value = "";

      return;

    }

    if (file.size > 5 * 1024 * 1024) {

      toast.error("Profile photo must not exceed 5MB.");

      event.target.value = "";

      return;

    }

    try {

      setUploadingImage(true);

      const uploadData = new FormData();

      uploadData.append("file", file);

      const response = await fetch("/api/upload", {

        method: "POST",

        body: uploadData,

      });

      const result: unknown = await response.json();

      if (!response.ok) {

        const message =

          typeof result === "object" &&

          result !== null &&

          "message" in result &&

          typeof result.message === "string"

            ? result.message

            : "Failed to upload profile photo.";

        throw new Error(message);

      }

      const secureUrl =

        typeof result === "object" &&

        result !== null &&

        "data" in result &&

        typeof result.data === "object" &&

        result.data !== null &&

        "secure_url" in result.data &&

        typeof result.data.secure_url === "string"

          ? result.data.secure_url

          : "";

      if (!secureUrl) {

        throw new Error("Cloudinary did not return an image URL.");

      }

      setProfileImage(secureUrl);

      setImageName(file.name);

      toast.success("Profile photo uploaded successfully.");

    } catch (error) {

      const message =

        error instanceof Error

          ? error.message

          : "Failed to upload profile photo.";

      toast.error(message);

      setProfileImage("");

      setImageName("");

    } finally {

      setUploadingImage(false);

      event.target.value = "";

    }

  };

  const removeImage = () => {

    setProfileImage("");

    setImageName("");

  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {

    event.preventDefault();

    if (uploadingImage) {

      toast.error("Please wait for the profile photo to finish uploading.");

      return;

    }

    if (

      !formData.firstName.trim() ||

      !formData.lastName.trim() ||

      !formData.dateOfBirth ||

      !formData.gender ||

      !formData.className ||

      !formData.guardianName.trim() ||

      !formData.guardianPhone.trim()

    ) {

      toast.error("Please complete all required fields.");

      return;

    }

    // Normalize the guardian phone number before validating and submitting it.
    // Accepts formats such as 08031234567, 8031234567, +2348031234567,
    // and 2348031234567, with optional spaces, brackets, or hyphens.
    const guardianPhone = formData.guardianPhone
      .trim()
      .replace(/[\s()-]/g, "");

    if (!/^\+?\d{10,15}$/.test(guardianPhone)) {
      toast.error(
        "Please enter a valid guardian phone number, e.g. 08031234567 or +2348031234567.",
      );
      return;
    }

    if (
      formData.guardianEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.guardianEmail.trim())
    ) {
      toast.error("Please enter a valid guardian email address.");
      return;
    }

    if (
      !formData.academicSession ||
      !academicSessions.some(
        (session) => session.name === formData.academicSession,
      )
    ) {
      toast.error("Please select a valid academic session.");
      return;
    }

    setLoading(true);

    try {

      const response = await fetch("/api/students", {

        method: "POST",

        headers: {

          "Content-Type": "application/json",

        },

        body: JSON.stringify({
          ...formData,
          guardianPhone,
          guardianEmail: formData.guardianEmail.trim(),
          profileImage,
        }),

      });

      const result: unknown = await response.json();

      if (!response.ok) {

        const message =

          typeof result === "object" &&

          result !== null &&

          "message" in result &&

          typeof result.message === "string"

            ? result.message

            : typeof result === "object" &&

                result !== null &&

                "error" in result &&

                typeof result.error === "string"

              ? result.error

              : "Unable to enroll student. Please try again.";

        throw new Error(message);

      }

      setCompleted(true);

      toast.success("Student enrolled successfully.");

    } catch (error) {

      const message =

        error instanceof Error

          ? error.message

          : "Something went wrong during enrollment.";

      toast.error(message);

    } finally {

      setLoading(false);

    }

  };

  const resetForm = () => {

    setFormData({ ...initialFormData, academicSession: formData.academicSession });

    setProfileImage("");

    setImageName("");

    setCompleted(false);

  };

  if (completed) {

    return (

      <main className="flex min-h-screen items-center justify-center bg-[#f6f8f7] px-5 py-10">

        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">

            <CheckCircle2 size={42} />

          </div>

          <h1 className="mt-6 text-2xl font-bold text-slate-900">

            Form completed

          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">

            The student has been successfully enrolled and the record has

            been saved to the school database.

          </p>

          <div className="mt-7 flex flex-col gap-3">

            <button

              type="button"

              onClick={resetForm}

              className="rounded-xl bg-[#145337] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d3c27]"

            >

              Register another student

            </button>

            <Link

              href="/admin-dashboard/students"

              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"

            >

              Back to student directory

            </Link>

          </div>

        </section>

      </main>

    );

  }

  return (

    <main className="min-h-screen bg-[#f6f8f7] text-slate-800">

      {/* Page header */}

      <header className="border-b border-slate-200/80 bg-white">

        <div className="mx-auto flex min-h-24 max-w-[1600px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">

          <div className="flex min-w-0 items-center gap-3">

            <Link

              href="/admin-dashboard/students"

              className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-[#145337]"

              aria-label="Back to students"

            >

              <ArrowLeft size={20} />

            </Link>

            <div className="min-w-0">

              <p className="hidden text-xs text-slate-400 sm:block">

                Student Management / Enrollment

              </p>

              <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">

                Enroll New Student

              </h1>

            </div>

          </div>

          <Link

            href="/admin-dashboard/students"

            className="hidden items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#145337] sm:flex"

          >

            Cancel

            <X size={17} />

          </Link>

        </div>

      </header>

      <div className="mx-auto max-w-[1200px] px-5 py-7 sm:px-8 lg:py-10">

        {/* Intro */}

        <div className="mb-8">

          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#1b5e3f]">

            Student Registration

          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">

            Student admission form

          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">

            Enter the student&apos;s information carefully. Fields marked with

            an asterisk are required.

          </p>

        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Personal information */}

          <FormSection

            icon={UserRound}

            title="Personal Information"

            description="Provide the student's basic personal details."

          >

            <div className="md:col-span-2">

              <label className="mb-2 block text-sm font-semibold text-slate-700">

                Profile Photo

              </label>

              <div className="flex flex-wrap items-center gap-4">

                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">

                  {profileImage ? (

                    <img

                      src={profileImage}

                      alt="Student preview"

                      className="h-full w-full object-cover"

                    />

                  ) : uploadingImage ? (

                    <div className="flex flex-col items-center gap-2 text-slate-400">

                      <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-[#145337]" />

                      <span className="text-[10px] font-semibold">Uploading</span>

                    </div>

                  ) : (

                    <ImagePlus size={28} className="text-slate-300" />

                  )}

                </div>

                <div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">

                    <ImagePlus size={17} />

                    {uploadingImage ? "Uploading..." : "Upload photo"}

                    <input

                      type="file"

                      accept="image/jpeg,image/png,image/webp"

                      onChange={handleImageChange}

                      disabled={uploadingImage}

                      className="hidden"

                    />

                  </label>

                  <p className="mt-2 text-xs text-slate-400">

                    JPG, PNG, or WebP. Maximum 5MB.

                  </p>

                  {imageName && (

                    <div className="mt-2 flex items-center gap-2 text-xs text-emerald-700">

                      <span className="max-w-48 truncate">{imageName}</span>

                      <button

                        type="button"

                        onClick={removeImage}

                        aria-label="Remove photo"

                        className="text-slate-400 hover:text-red-500"

                      >

                        <X size={14} />

                      </button>

                    </div>

                  )}

                </div>

              </div>

            </div>

            <FormField

              label="First Name"

              name="firstName"

              value={formData.firstName}

              onChange={handleChange}

              placeholder="Enter first name"

              required

            />

            <FormField

              label="Middle Name"

              name="middleName"

              value={formData.middleName}

              onChange={handleChange}

              placeholder="Enter middle name"

            />

            <FormField

              label="Last Name"

              name="lastName"

              value={formData.lastName}

              onChange={handleChange}

              placeholder="Enter last name"

              required

            />

            <FormField

              label="Date of Birth"

              name="dateOfBirth"

              type="date"

              value={formData.dateOfBirth}

              onChange={handleChange}

              required

            />

            <SelectField

              label="Gender"

              name="gender"

              value={formData.gender}

              onChange={handleChange}

              placeholder="Select gender"

              options={["Male", "Female"]}

              required

            />

            <FormField

              label="Nationality"

              name="nationality"

              value={formData.nationality}

              onChange={handleChange}

              placeholder="Enter nationality"

              required

            />

            <FormField

              label="State of Origin"

              name="stateOfOrigin"

              value={formData.stateOfOrigin}

              onChange={handleChange}

              placeholder="Enter state of origin"

            />

            <div className="md:col-span-2">

              <FormField

                label="Residential Address"

                name="address"

                value={formData.address}

                onChange={handleChange}

                placeholder="Enter student's residential address"

                required

              />

            </div>

          </FormSection>

          {/* Academic information */}

          <FormSection

            icon={GraduationCap}

            title="Academic Information"

            description="Assign the student to an academic session and class."

          >

            <FormField

              label="Admission Number"

              name="admissionNo"

              value={formData.admissionNo}

              onChange={handleChange}

              placeholder="Auto-generated by the system"

              helperText="Leave blank to let the system generate an admission number automatically."

            />

            <div>
              <SelectField
                label="Academic Session"
                name="academicSession"
                value={formData.academicSession}
                onChange={handleChange}
                placeholder={
                  loadingSessions
                    ? "Loading academic sessions..."
                    : academicSessions.length === 0
                      ? "No academic sessions available"
                      : "Select academic session"
                }
                options={academicSessions.map((session) => session.name)}
                required
              />

              {loadingSessions && (
                <p className="mt-2 text-xs text-slate-500">
                  Fetching academic sessions...
                </p>
              )}

              {!loadingSessions && academicSessions.length === 0 && (
                <p className="mt-2 text-xs text-red-500">
                  No academic sessions found. Please create an academic session first.
                </p>
              )}
            </div>

            <SelectField

              label="Class"

              name="className"

              value={formData.className}

              onChange={handleChange}

              placeholder="Select class"

              options={classOptions}

              required

            />

            <FormField

              label="Previous School"

              name="previousSchool"

              value={formData.previousSchool}

              onChange={handleChange}

              placeholder="Enter previous school"

            />

          </FormSection>

          {/* Guardian information */}

          <FormSection

            icon={Users}

            title="Guardian Information"

            description="Enter the details of the student's parent or guardian."

          >

            <FormField

              label="Guardian Full Name"

              name="guardianName"

              value={formData.guardianName}

              onChange={handleChange}

              placeholder="Enter full name"

              required

            />

            <SelectField

              label="Relationship"

              name="guardianRelationship"

              value={formData.guardianRelationship}

              onChange={handleChange}

              placeholder="Select relationship"

              options={[

                "Father",

                "Mother",

                "Guardian",

                "Grandfather",

                "Grandmother",

                "Uncle",

                "Aunt",

                "Other",

              ]}

              required

            />

            <FormField

              label="Phone Number"

              name="guardianPhone"

              type="tel"

              value={formData.guardianPhone}

              onChange={handleChange}

              placeholder="08031234567 or +2348031234567"

              required

            />

            <FormField

              label="Email Address"

              name="guardianEmail"

              type="email"

              value={formData.guardianEmail}

              onChange={handleChange}

              placeholder="guardian@example.com"

            />

            <div className="md:col-span-2">

              <FormField

                label="Guardian Address"

                name="guardianAddress"

                value={formData.guardianAddress}

                onChange={handleChange}

                placeholder="Enter guardian's residential address"

              />

            </div>

          </FormSection>

          {/* Emergency contact */}

          <FormSection

            icon={ShieldCheck}

            title="Emergency Contact"

            description="Provide an alternative contact for emergencies."

          >

            <FormField

              label="Contact Full Name"

              name="emergencyName"

              value={formData.emergencyName}

              onChange={handleChange}

              placeholder="Enter emergency contact name"

            />

            <FormField

              label="Phone Number"

              name="emergencyPhone"

              type="tel"

              value={formData.emergencyPhone}

              onChange={handleChange}

              placeholder="08012345678"

            />

            <FormField

              label="Relationship"

              name="emergencyRelationship"

              value={formData.emergencyRelationship}

              onChange={handleChange}

              placeholder="e.g. Uncle, Aunt"

            />

          </FormSection>

          {/* Medical information */}

          <FormSection

            icon={FileText}

            title="Medical Information"

            description="Record relevant health and medical details."

          >

            <SelectField

              label="Blood Group"

              name="bloodGroup"

              value={formData.bloodGroup}

              onChange={handleChange}

              placeholder="Select blood group"

              options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]}

            />

            <SelectField

              label="Genotype"

              name="genotype"

              value={formData.genotype}

              onChange={handleChange}

              placeholder="Select genotype"

              options={["AA", "AS", "AC", "SS", "SC", "Other", "Unknown"]}

            />

            <div className="md:col-span-2">

              <TextAreaField

                label="Medical Conditions or Allergies"

                name="medicalConditions"

                value={formData.medicalConditions}

                onChange={handleChange}

                placeholder="Enter any relevant medical conditions, allergies, or special requirements..."

              />

            </div>

          </FormSection>

          {/* Submission */}

          <section className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 sm:p-6">

            <div className="flex items-start gap-3">

              <Lock size={20} className="mt-0.5 shrink-0 text-[#145337]" />

              <div>

                <h3 className="text-sm font-bold text-[#145337]">

                  Review before submitting

                </h3>

                <p className="mt-1 text-xs leading-5 text-emerald-800/70">

                  Please confirm that the information provided is accurate.

                  Student records will be stored securely in the

                  school management system.

                </p>

              </div>

            </div>

          </section>

          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">

            <Link

              href="/admin-dashboard/students"

              className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"

            >

              Cancel

            </Link>

            <button

              type="submit"

              disabled={loading || loadingSessions || academicSessions.length === 0}

              className="flex items-center justify-center gap-3 rounded-xl bg-[#145337] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#145337]/10 transition hover:bg-[#0d3c27] disabled:cursor-not-allowed disabled:opacity-60"

            >

              {loading ? "Processing..." : "Complete Enrollment"}

              {!loading && <ArrowRight size={18} />}

            </button>

          </div>

        </form>

      </div>

    </main>

  );

}

/* Reusable form components */

function FormSection({

  icon: Icon,

  title,

  description,

  children,

}: {

  icon: typeof UserRound;

  title: string;

  description: string;

  children: React.ReactNode;

}) {

  return (

    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">

      <div className="flex items-start gap-3 border-b border-slate-100 p-5 sm:p-7">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e7f3ec] text-[#145337]">

          <Icon size={21} />

        </div>

        <div>

          <h3 className="text-lg font-bold text-slate-900">{title}</h3>

          <p className="mt-1 text-sm leading-5 text-slate-400">

            {description}

          </p>

        </div>

      </div>

      <div className="grid gap-5 p-5 sm:p-7 md:grid-cols-2">{children}</div>

    </section>

  );

}

function FormField({

  label,

  name,

  value,

  onChange,

  placeholder,

  type = "text",

  required = false,

  helperText,

}: {

  label: string;

  name: string;

  value: string;

  onChange: (

    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,

  ) => void;

  placeholder?: string;

  type?: string;

  required?: boolean;

  helperText?: string;

}) {

  return (

    <div>

      <label

        htmlFor={name}

        className="mb-2 block text-sm font-semibold text-slate-700"

      >

        {label}

        {required && <span className="ml-1 text-red-500">*</span>}

      </label>

      <input

        id={name}

        name={name}

        type={type}

        value={value}

        onChange={onChange}

        placeholder={placeholder}

        required={required}

        className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#145337] focus:bg-white focus:ring-4 focus:ring-[#145337]/10"

      />

      {helperText && (

        <p className="mt-1.5 text-xs text-slate-400">{helperText}</p>

      )}

    </div>

  );

}

function SelectField({

  label,

  name,

  value,

  onChange,

  options,

  placeholder = "Select an option",

  required = false,

}: {

  label: string;

  name: string;

  value: string;

  onChange: (

    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,

  ) => void;

  options: string[];

  placeholder?: string;

  required?: boolean;

}) {

  return (

    <div>

      <label

        htmlFor={name}

        className="mb-2 block text-sm font-semibold text-slate-700"

      >

        {label}

        {required && <span className="ml-1 text-red-500">*</span>}

      </label>

      <div className="relative">

        <select

          id={name}

          name={name}

          value={value}

          onChange={onChange}

          required={required}

          className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm text-slate-800 outline-none transition focus:border-[#145337] focus:bg-white focus:ring-4 focus:ring-[#145337]/10"

        >

          <option value="">{placeholder}</option>

          {options.map((option) => (

            <option key={option} value={option}>

              {option}

            </option>

          ))}

        </select>

        <ChevronDown

          size={17}

          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"

        />

      </div>

    </div>

  );

}

function TextAreaField({

  label,

  name,

  value,

  onChange,

  placeholder,

}: {

  label: string;

  name: string;

  value: string;

  onChange: (

    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,

  ) => void;

  placeholder?: string;

}) {

  return (

    <div>

      <label

        htmlFor={name}

        className="mb-2 block text-sm font-semibold text-slate-700"

      >

        {label}

      </label>

      <textarea

        id={name}

        name={name}

        value={value}

        onChange={onChange}

        placeholder={placeholder}

        rows={4}

        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#145337] focus:bg-white focus:ring-4 focus:ring-[#145337]/10"

      />

    </div>

  );

}