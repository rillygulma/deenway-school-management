"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  HeartHandshake,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";

const programs = [
  {
    number: "01",
    title: "Islamic Education",
    description:
      "Building strong Islamic foundations through Qur'anic studies, moral guidance, and practical knowledge of the faith.",
    icon: BookOpen,
  },
  {
    number: "02",
    title: "Secular Education",
    description:
      "Providing quality academic learning that develops critical thinking, creativity, and lifelong learning skills.",
    icon: GraduationCap,
  },
  {
    number: "03",
    title: "Character Development",
    description:
      "Nurturing responsible, respectful, confident, and compassionate students prepared for a meaningful future.",
    icon: HeartHandshake,
  },
];

const values = [
  "Academic excellence",
  "Islamic values and integrity",
  "Respect and responsibility",
  "Creativity and innovation",
];

const highlights = [
  {
    value: "01",
    title: "Quality Education",
    description: "A balanced approach to academic and Islamic learning.",
  },
  {
    value: "02",
    title: "Student Focused",
    description: "A supportive environment where every learner matters.",
  },
  {
    value: "03",
    title: "Future Ready",
    description: "Equipping students with knowledge and practical skills.",
  },
];

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <main className="min-h-screen overflow-hidden bg-[#fbfcfa] text-slate-900">
      {/* Navigation */}
      <header className="absolute left-0 right-0 top-0 z-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <nav className="flex h-24 items-center justify-between border-b border-white/20">
            <Link
              href="/"
              className="flex items-center gap-3"
              onClick={closeMenu}
            >
              <Image
                src="/images/deenway-logo.jpg"
                alt="Deenway Islamic School logo"
                width={56}
                height={56}
                className="rounded-full border-2 border-white object-contain"
                priority
              />
              <div className="leading-tight">
                <span className="block text-sm font-bold text-white sm:text-base">
                  DEENWAY ISLAMIC
                </span>
                <span className="block text-xs font-medium tracking-[0.16em] text-emerald-100">
                  SCHOOL
                </span>
              </div>
            </Link>

            {/* Desktop navigation */}
            <div className="hidden items-center gap-8 lg:flex">
              <Link
                href="#home"
                className="text-sm font-medium text-white transition hover:text-emerald-200"
              >
                Home
              </Link>
              <Link
                href="#about"
                className="text-sm font-medium text-white/80 transition hover:text-white"
              >
                About Us
              </Link>
              <Link
                href="#programs"
                className="text-sm font-medium text-white/80 transition hover:text-white"
              >
                Our Programs
              </Link>
              <Link
                href="#values"
                className="text-sm font-medium text-white/80 transition hover:text-white"
              >
                Our Values
              </Link>
              <Link
                href="#contact"
                className="text-sm font-medium text-white/80 transition hover:text-white"
              >
                Contact
              </Link>
            </div>

            <div className="hidden items-center gap-4 lg:flex">
              <Link
                href="/login"
                className="text-sm font-semibold text-white transition hover:text-emerald-200"
              >
                Sign In
              </Link>
              <Link
                href="/login"
                className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#145337] transition hover:bg-emerald-50"
              >
                School Portal
                <ArrowUpRight size={16} />
              </Link>
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg p-2 text-white transition hover:bg-white/10 lg:hidden"
            >
              {mobileMenuOpen ? <X size={25} /> : <Menu size={25} />}
            </button>
          </nav>

          {/* Mobile navigation */}
          {mobileMenuOpen && (
            <div className="rounded-b-2xl bg-white p-5 shadow-xl lg:hidden">
              <div className="flex flex-col gap-1">
                {[
                  ["Home", "#home"],
                  ["About Us", "#about"],
                  ["Our Programs", "#programs"],
                  ["Our Values", "#values"],
                  ["Contact", "#contact"],
                ].map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeMenu}
                    className="rounded-lg px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-[#145337]"
                  >
                    {label}
                  </Link>
                ))}
                <div className="mt-3 border-t border-slate-100 pt-4">
                  <Link
                    href="/login"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 rounded-full bg-[#145337] px-5 py-3 text-sm font-bold text-white"
                  >
                    Access School Portal
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Hero section */}
      <section
        id="home"
        className="relative flex min-h-180 items-center overflow-hidden bg-[#104b32] pt-28 sm:min-h-[780px]"
      >
        {/* Decorative shapes */}
        <div className="pointer-events-none absolute -right-40 -top-40 h-137.5 w-137.5 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-100 w-100 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-50 -left-45 h-125 w-125 rounded-full bg-[#0b3d29] opacity-80" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-20">
          {/* Hero content */}
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-100">
              <Sparkles size={14} />
              Excellence in Education
            </div>

            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-7xl">
              Raising minds.
              <span className="mt-2 block text-[#d7b75a]">
                Shaping futures.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-emerald-50/80 sm:text-lg">
              Welcome to Deenway Islamic School, Birnin Kebbi. We combine
              quality secular education with sound Islamic values to nurture
              knowledgeable, confident, and responsible future leaders.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#d7b75a] px-6 py-4 text-sm font-bold text-[#173d2b] transition hover:bg-[#e7cb7c]"
              >
                Access School Portal
                <ArrowRight
                  size={18}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <Link
                href="#about"
                className="inline-flex items-center justify-center gap-3 rounded-full border border-white/30 px-6 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Discover Our School
                <ArrowDownIcon />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-emerald-100/70">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#d7b75a]" />
                Holistic learning
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#d7b75a]" />
                Values-driven
              </span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto w-full max-w-lg lg:ml-auto">
            <div className="absolute -inset-5 rounded-[3rem] border border-white/10" />
            <div className="relative overflow-hidden rounded-[2.5rem] border border-white/15 bg-[#195d40] p-3 shadow-2xl">
              <div className="relative flex min-h-97.5 flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-[#e8f0e7] px-6 py-12 text-center sm:min-h-[470px]">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#d7b75a]/20" />
                <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#145337]/10" />

                <div className="relative z-10 rounded-full bg-white p-3 shadow-lg">
                  <Image
                    src="/images/deenway-logo.jpg"
                    alt="Deenway Islamic School official logo"
                    width={190}
                    height={190}
                    className="h-40 w-40 rounded-full object-contain sm:h-48 sm:w-48"
                    priority
                  />
                </div>

                <p className="relative z-10 mt-7 text-xs font-bold uppercase tracking-[0.24em] text-[#145337]">
                  Deenway Islamic School
                </p>

                <h2 className="relative z-10 mt-3 max-w-xs text-2xl font-bold leading-tight text-[#173d2b] sm:text-3xl">
                  Committed to Raising Virtuous Leaders
                </h2>

                <div className="relative z-10 mt-5 h-1 w-16 rounded-full bg-[#d7b75a]" />

                <p className="relative z-10 mt-4 text-sm font-medium text-slate-500">
                  Birnin Kebbi, Kebbi State
                </p>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border border-white/20 bg-white px-4 py-3 shadow-xl sm:-left-8">
              <div className="rounded-xl bg-[#e7f3ec] p-2.5 text-[#145337]">
                <ShieldCheck size={23} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Our commitment
                </p>
                <p className="text-sm font-bold text-slate-800">
                  Knowledge & Character
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="relative z-20 mx-auto -mt-1 max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid overflow-hidden rounded-3xl bg-white shadow-[0_12px_50px_rgba(15,61,38,0.08)] sm:grid-cols-3">
          {highlights.map((highlight, index) => (
            <div
              key={highlight.value}
              className={`p-7 sm:p-8 ${
                index !== 0 ? "border-t border-slate-100 sm:border-l sm:border-t-0" : ""
              }`}
            >
              <p className="text-sm font-bold tracking-wider text-[#d0aa45]">
                {highlight.value}
              </p>
              <h3 className="mt-3 text-lg font-bold text-[#173d2b]">
                {highlight.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {highlight.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About section */}
      <section id="about" className="scroll-mt-10 px-5 py-24 sm:px-8 lg:px-10 lg:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div className="relative">
            <div className="absolute -left-5 -top-5 h-28 w-28 rounded-3xl border-2 border-[#d7b75a]/30" />
            <div className="relative overflow-hidden rounded-4xl bg-[#e7f3ec] p-6 sm:p-10">
              <div className="flex min-h-87.5 flex-col justify-between rounded-3xl bg-[#145337] p-7 sm:min-h-[410px] sm:p-10">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d7b75a]">
                    Our identity
                  </p>
                  <h3 className="mt-5 text-3xl font-bold leading-tight text-white sm:text-4xl">
                    Learning with purpose. Living with values.
                  </h3>
                </div>

                <div>
                  <div className="mb-5 h-px bg-white/20" />
                  <p className="text-sm leading-7 text-emerald-50/75">
                    Developing the next generation through knowledge,
                    discipline, compassion, and a commitment to excellence.
                  </p>
                  <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#d7b75a]">
                    <BookOpen size={18} />
                    Education for a better tomorrow
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-3 rounded-2xl bg-[#d7b75a] px-5 py-4 shadow-lg sm:-right-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#173d2b]">
                Our motto
              </p>
              <p className="mt-1 text-sm font-bold text-[#173d2b]">
                Raising Virtuous Leaders
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#1b5e3f]">
              About Deenway
            </p>
            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Where knowledge meets character.
            </h2>
            <p className="mt-6 text-base leading-8 text-slate-600">
              Deenway Islamic School is an educational institution in Birnin
              Kebbi, dedicated to providing students with quality secular and
              religious education.
            </p>
            <p className="mt-4 text-base leading-8 text-slate-600">
              Our approach focuses on developing well-rounded individuals who
              can excel academically, uphold strong moral values, and make
              positive contributions to their communities.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {values.map((value) => (
                <div key={value} className="flex items-start gap-3">
                  <CheckCircle2
                    size={19}
                    className="mt-0.5 shrink-0 text-[#1b5e3f]"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href="#programs"
              className="group mt-9 inline-flex items-center gap-3 text-sm font-bold text-[#145337]"
            >
              Explore our educational programs
              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Programs section */}
      <section
        id="programs"
        className="scroll-mt-10 bg-[#f0f5f0] px-5 py-24 sm:px-8 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#1b5e3f]">
                What we offer
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight text-slate-900 sm:text-5xl">
                A foundation for lifelong success.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-slate-500">
              We encourage students to discover their potential through
              learning, character, and purposeful growth.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {programs.map((program) => {
              const Icon = program.icon;

              return (
                <article
                  key={program.number}
                  className="group rounded-3xl border border-slate-200/80 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#145337]/5 sm:p-9"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e7f3ec] text-[#145337] transition group-hover:bg-[#145337] group-hover:text-white">
                      <Icon size={27} strokeWidth={1.7} />
                    </div>
                    <span className="text-4xl font-bold text-slate-100">
                      {program.number}
                    </span>
                  </div>

                  <h3 className="mt-8 text-xl font-bold text-slate-900">
                    {program.title}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-500">
                    {program.description}
                  </p>

                  <div className="mt-8 h-px bg-slate-100" />
                  <div className="mt-5 flex items-center gap-2 text-sm font-bold text-[#145337]">
                    Learn more
                    <ArrowUpRight size={17} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Values section */}
      <section
        id="values"
        className="scroll-mt-10 bg-[#145337] px-5 py-24 sm:px-8 lg:px-10 lg:py-28"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d7b75a]">
              Our values
            </p>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-5xl">
              More than education. A way of life.
            </h2>
            <p className="mt-6 max-w-xl text-base leading-8 text-emerald-50/75">
              We believe that true education goes beyond the classroom. It
              inspires integrity, builds confidence, and prepares students to
              lead with wisdom and compassion.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {values.map((value, index) => (
              <div
                key={value}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:bg-white/10"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#d7b75a]">
                    0{index + 1}
                  </span>
                  <CheckCircle2 size={19} className="text-emerald-200" />
                </div>
                <h3 className="mt-7 text-base font-bold text-white">
                  {value}
                </h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="px-5 py-24 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-4xl bg-[#e7f0e8] px-7 py-14 text-center sm:px-12 lg:px-20">
          <div className="mx-auto max-w-3xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#145337] shadow-sm">
              <Users size={28} />
            </div>
            <h2 className="mt-7 text-3xl font-bold leading-tight text-[#173d2b] sm:text-5xl">
              Be part of our growing community.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-slate-600">
              Stay connected with Deenway Islamic School. Access our school
              portal to manage academic activities and stay informed.
            </p>
            <Link
              href="/login"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#145337] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#0d3c27]"
            >
              Enter School Portal
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-[#0b3021] px-5 pt-16 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 pb-14 md:grid-cols-[1.5fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <Image
                  src="/images/deenway-logo.jpg"
                  alt="Deenway Islamic School logo"
                  width={60}
                  height={60}
                  className="rounded-full object-contain"
                />
                <div>
                  <h3 className="font-bold text-white">
                    Deenway Islamic School
                  </h3>
                  <p className="mt-1 text-xs tracking-wider text-emerald-200/60">
                    BIRNIN KEBBI
                  </p>
                </div>
              </div>
              <p className="mt-6 max-w-sm text-sm leading-7 text-emerald-100/60">
                Providing quality secular and religious education while
                raising virtuous leaders for a better tomorrow.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">Quick Links</h3>
              <div className="mt-5 flex flex-col gap-3">
                <Link
                  href="#about"
                  className="text-sm text-emerald-100/60 transition hover:text-white"
                >
                  About Us
                </Link>
                <Link
                  href="#programs"
                  className="text-sm text-emerald-100/60 transition hover:text-white"
                >
                  Our Programs
                </Link>
                <Link
                  href="#values"
                  className="text-sm text-emerald-100/60 transition hover:text-white"
                >
                  Our Values
                </Link>
                <Link
                  href="/login"
                  className="text-sm text-emerald-100/60 transition hover:text-white"
                >
                  School Portal
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">Contact Us</h3>
              <div className="mt-5 space-y-3 text-sm leading-7 text-emerald-100/60">
                <p>Birnin Kebbi, Kebbi State, Nigeria</p>
                <p>Deenway Islamic School</p>
                <p>Quality Education. Strong Values.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/10 py-7 text-xs text-emerald-100/40 sm:flex-row">
            <p>
              © {new Date().getFullYear()} Deenway Islamic School. All rights
              reserved.
            </p>
            <p>Committed to Raising Virtuous Leaders</p>
          </div>
        </div>
      </footer>
    </main>
  );
}

function ArrowDownIcon() {
  return <ChevronDown size={17} />;
}