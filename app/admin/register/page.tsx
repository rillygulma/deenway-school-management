"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  BookOpen,
  Sparkles,
} from "lucide-react";

export default function AdminRegisterPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNo: "",
    password: "",
    confirmPassword: "",
    registrationKey: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setMessage("");
    setSuccess(false);

    if (formData.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/admin/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          phoneNo: formData.phoneNo,
          password: formData.password,
          registrationKey: formData.registrationKey,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess(true);
      setMessage("Administrator account created successfully!");

      setFormData({
        fullName: "",
        email: "",
        phoneNo: "",
        password: "",
        confirmPassword: "",
        registrationKey: "",
      });

      setTimeout(() => {
        router.push("/login");
      }, 2000);

    } catch (error: unknown) {
      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-14 rounded-xl border border-slate-200 bg-white pl-12 pr-12 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#1b5e3f] focus:ring-4 focus:ring-[#1b5e3f]/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <main className="min-h-screen bg-[#f4f7f4]">

      {/* Navigation */}
      <header className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-10">

          <Link href="/" className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-full border border-[#d7b75a]/50">
              <Image
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School Logo"
                fill
                className="object-cover"
                priority
              />
            </div>

            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#104b32]">
                DEENWAY ISLAMIC SCHOOL
              </h2>
              <p className="text-xs text-slate-500">
                Birnin Kebbi, Kebbi State
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="hidden items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#1b5e3f] sm:flex"
          >
            <ArrowLeft size={17} />
            Back to Website
          </Link>
        </div>
      </header>

      {/* Registration Content */}
      <section className="mx-auto grid min-h-[calc(100vh-81px)] max-w-7xl items-center gap-10 px-5 py-10 lg:grid-cols-2 lg:gap-16 lg:px-10">

        {/* Branding Panel */}
        <div className="relative hidden min-h-[680px] overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#104b32] via-[#145337] to-[#0b3021] p-10 text-white shadow-2xl shadow-green-950/10 lg:flex lg:flex-col lg:justify-between xl:p-14">

          {/* Decorative elements */}
          <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full border-[40px] border-white/5" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border-[40px] border-[#d7b75a]/10" />

          <div className="relative z-10">

            <div className="mb-10 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#d7b75a] bg-white shadow-xl">
              <Image
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School"
                width={100}
                height={100}
                className="h-full w-full object-cover"
              />
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-[#d7b75a]/40 bg-[#d7b75a]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#f2d98e]">
              <Sparkles size={14} />
              School Administration
            </span>

            <h1 className="mt-8 max-w-lg text-4xl font-extrabold leading-tight xl:text-5xl">
              Welcome to
              <span className="mt-2 block text-[#d7b75a]">
                Deenway Islamic School
              </span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-8 text-green-50/80">
              A commitment to academic excellence, moral discipline
              and Islamic values. Create your administrator account
              to manage and oversee school operations.
            </p>

          </div>

          <div className="relative z-10 space-y-5">

            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d7b75a]/15 text-[#e9cb78]">
                <GraduationCap size={25} />
              </div>
              <div>
                <h3 className="font-bold">Academic Excellence</h3>
                <p className="mt-1 text-sm text-green-50/70">
                  Supporting quality education and student development.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d7b75a]/15 text-[#e9cb78]">
                <BookOpen size={25} />
              </div>
              <div>
                <h3 className="font-bold">Knowledge & Values</h3>
                <p className="mt-1 text-sm text-green-50/70">
                  Building character through secular and religious education.
                </p>
              </div>
            </div>

            <p className="border-t border-white/10 pt-6 text-xs tracking-wide text-green-50/50">
              © {new Date().getFullYear()} Deenway Islamic School. All rights reserved.
            </p>

          </div>
        </div>

        {/* Registration Form */}
        <div className="mx-auto w-full max-w-xl">

          {/* Mobile Branding */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-[#d7b75a]">
              <Image
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School"
                fill
                className="object-cover"
                priority
              />
            </div>

            <div>
              <h2 className="font-extrabold text-[#104b32]">
                DEENWAY ISLAMIC SCHOOL
              </h2>
              <p className="text-xs text-slate-500">
                Birnin Kebbi, Kebbi State
              </p>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-9">

            {/* Form Heading */}
            <div className="mb-8">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e7f3ec] text-[#1b5e3f]">
                <ShieldCheck size={29} />
              </div>

              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#b18a32]">
                Administrator Portal
              </p>

              <h2 className="text-2xl font-extrabold tracking-tight text-[#104b32] sm:text-3xl">
                Create Admin Account
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Complete the form below to register an administrator
                for the school management system.
              </p>
            </div>

            {/* Feedback */}
            {message && (
              <div
                className={`mb-6 flex items-start gap-3 rounded-xl p-4 text-sm ${
                  success
                    ? "border border-green-200 bg-green-50 text-green-700"
                    : "border border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {success ? (
                  <CheckCircle2 size={20} className="shrink-0" />
                ) : (
                  <AlertCircle size={20} className="shrink-0" />
                )}
                <p>{message}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Full Name */}
              <div>
                <label htmlFor="fullName" className={labelClass}>
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Enter full name"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    minLength={3}
                    maxLength={100}
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="admin@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    autoComplete="email"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phoneNo" className={labelClass}>
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    id="phoneNo"
                    name="phoneNo"
                    type="tel"
                    placeholder="Enter phone number"
                    value={formData.phoneNo}
                    onChange={handleChange}
                    autoComplete="tel"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className={labelClass}>
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Minimum 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1b5e3f]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1b5e3f]"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Registration Key */}
              <div>
                <label htmlFor="registrationKey" className={labelClass}>
                  Admin Registration Key <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    id="registrationKey"
                    name="registrationKey"
                    type="password"
                    placeholder="Enter registration key"
                    value={formData.registrationKey}
                    onChange={handleChange}
                    required
                    autoComplete="off"
                    className={inputClass}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Contact the system administrator for your registration key.
                </p>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#145337] px-5 font-bold text-white shadow-lg shadow-green-900/10 transition-all hover:bg-[#104b32] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={20} />
                    Register Administrator
                  </>
                )}
              </button>
            </form>

            {/* Login Link */}
            <div className="mt-7 border-t border-slate-100 pt-6 text-center">
              <p className="text-sm text-slate-500">
                Already have an administrator account?
              </p>
              <Link
                href="/admin/login"
                className="mt-2 inline-block text-sm font-bold text-[#1b5e3f] transition hover:text-[#c99b36]"
              >
                Sign in to Admin Portal
              </Link>
            </div>

            {/* Security Notice */}
            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#f4f7f4] p-3 text-xs text-slate-500">
              <ShieldCheck size={16} className="text-[#1b5e3f]" />
              Secure Administrator Registration
            </div>

          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Deenway Islamic School, Birnin Kebbi.
            <br />
            All rights reserved.
          </p>

        </div>
      </section>
    </main>
  );
}