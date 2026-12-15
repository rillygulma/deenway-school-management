
"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { toast } from "react-hot-toast";

interface LoginResponse {
  success?: boolean;
  message?: string;
  role?: string;
  redirectTo?: string;
  user?: {
    id: string;
    fullName: string;
    role: string;
  };
}

const ALLOWED_DASHBOARDS = [
  "/admin-dashboard",
  "/teacher-dashboard",
  "/account-officer-dashboard",
  "/guardian-dashboard",
];

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter your login details.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          identifier: email.trim(),
          password,
          rememberMe,
        }),
      });

      const data: LoginResponse = await response.json();

      if (!response.ok || !data.success) {
        toast.error(
          data.message || "Unable to login. Please try again.",
        );
        return;
      }

      // Validate the dashboard returned by the server.
      if (
        !data.redirectTo ||
        !ALLOWED_DASHBOARDS.includes(data.redirectTo)
      ) {
        toast.error("Invalid dashboard destination.");
        return;
      }

      toast.success(
        `Welcome back, ${data.user?.fullName || "User"}!`,
      );

      // Navigate to the dashboard assigned to the account role.
      router.replace(data.redirectTo);
      router.refresh();
    } catch (error) {
      console.error("LOGIN ERROR:", error);

      toast.error(
        "Unable to connect to the server. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f7f4]">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">

        {/* Branding panel */}
        <section className="relative hidden overflow-hidden bg-[#104b32] lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-48 -top-48 h-150 w-150 rounded-full border border-white/10" />
          <div className="absolute -bottom-48 -left-48 h-150 w-150 rounded-full border border-white/10" />

          <div className="relative z-10 p-10 xl:p-14">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School logo"
                width={68}
                height={68}
                className="rounded-full border-2 border-white/20 object-contain"
                priority
              />

              <div>
                <p className="font-bold tracking-wide text-white">
                  DEENWAY ISLAMIC
                </p>
                <p className="text-sm tracking-[0.25em] text-emerald-100">
                  SCHOOL
                </p>
              </div>
            </Link>
          </div>

          <div className="relative z-10 px-10 pb-12 xl:px-20 xl:pb-20">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-emerald-100">
              <Sparkles size={14} />
              Welcome to our community
            </div>

            <h1 className="max-w-xl text-4xl font-bold leading-tight text-white xl:text-6xl">
              Empowering learners.
              <span className="mt-2 block text-[#d7b75a]">
                Inspiring leaders.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-emerald-50/75">
              Access your school community from one secure platform.
              Stay connected to learning, school activities, and
              important announcements.
            </p>

            <div className="mt-10 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#d7b75a]">
                <ShieldCheck size={23} />
              </div>

              <div>
                <p className="text-sm font-semibold text-white">
                  Your school, connected
                </p>
                <p className="mt-1 text-xs text-emerald-100/60">
                  Built for students, teachers, guardians, and administrators.
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 border-t border-white/10 px-10 py-6 xl:px-14">
            <p className="text-xs font-medium tracking-wide text-emerald-100/50">
              COMMITTED TO RAISING VIRTUOUS LEADERS
            </p>
          </div>
        </section>

        {/* Login panel */}
        <section className="flex min-h-screen flex-col justify-between px-5 py-8 sm:px-10 lg:px-14 xl:px-24">

          <div className="flex items-center justify-between lg:justify-end">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#145337] lg:hidden"
            >
              <ArrowLeft size={17} />
              Back to home
            </Link>

            <Link
              href="/"
              className="hidden items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#145337] lg:flex"
            >
              Back to website
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mx-auto w-full max-w-md py-12">

            {/* Mobile logo */}
            <div className="mb-10 flex flex-col items-center text-center lg:hidden">
              <Image
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School logo"
                width={90}
                height={90}
                className="rounded-full object-contain"
              />

              <h2 className="mt-4 text-lg font-bold text-[#145337]">
                Deenway Islamic School
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Birnin Kebbi
              </p>
            </div>

            <div className="mb-9">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e3f0e7] text-[#145337]">
                <LockKeyhole size={23} />
              </div>

              <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#1b5e3f]">
                School Portal
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Welcome back
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Sign in to access your Deenway Islamic School account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Login identifier */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email, Employee ID or Admission Number
                </label>

                <div className="relative">
                  <Mail
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="email"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your login identifier"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={loading}
                    required
                    className="h-14 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#1b5e3f] focus:ring-4 focus:ring-[#1b5e3f]/10 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="mb-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>
                </div>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={loading}
                    required
                    className="h-14 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#1b5e3f] focus:ring-4 focus:ring-[#1b5e3f]/10 disabled:opacity-60"
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#145337]"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                      setRememberMe(event.target.checked)
                    }
                    disabled={loading}
                    className="h-4 w-4 rounded border-slate-300 accent-[#145337]"
                  />

                  <span className="text-sm text-slate-500">
                    Remember me
                  </span>
                </label>

                <Link
                  href="/forgot-password"
                  className="text-sm font-semibold text-[#145337] transition hover:text-[#0d3c27]"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#145337] text-sm font-bold text-white shadow-lg shadow-[#145337]/10 transition hover:bg-[#0d3c27] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to portal
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            {/* Security notice */}
            <div className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-[#145337]"
              />

              <p className="text-xs leading-5 text-slate-500">
                Your school account is intended for authorized users.
                Keep your login credentials private.
              </p>
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">
              Need help accessing your account? Contact the school
              administrator.
            </p>
          </div>

          <div className="pt-8 text-center lg:text-right">
            <p className="text-xs text-slate-400">
              © {new Date().getFullYear()} Deenway Islamic School,
              Birnin Kebbi
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
