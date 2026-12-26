"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ShieldCheck,
  UploadCloud,
  BookOpen,
  Calendar,
  CalendarCheck2,
  Users,
  CheckCircle2,
  PenTool,
  GraduationCap,
  MapPin,
} from "lucide-react";
import MagneticButton from "@/components/MagneticButton";
import CampusVerifiedBadge from "@/components/CampusVerifiedBadge";
import UpcomingEventsPreview from "@/components/UpcomingEventsPreview";

const headlineLines = ["Find what's", "actually happening", "on campus."];

const steps = [
  {
    number: "1",
    icon: UploadCloud,
    title: "Share a poster or details",
    detail: "Clubs upload an event flyer or type in the basics in seconds — no spreadsheets or long forms.",
  },
  {
    number: "2",
    icon: ShieldCheck,
    title: "Reviewed by campus staff",
    detail: "Every listing is double-checked for room availability and accuracy before it reaches students.",
  },
  {
    number: "3",
    icon: CalendarCheck2,
    title: "Save it, clash-free",
    detail: "Approved events show up in the feed and fit right around your personal campus schedule.",
  },
];

export default function LandingPage() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();

  const headlineScale = useTransform(scrollY, [0, 450], [1, 0.88]);
  const headlineOpacity = useTransform(scrollY, [0, 350], [1, 0]);
  const headlineY = useTransform(scrollY, [0, 450], [0, -45]);
  const cardsY = useTransform(scrollY, [0, 450], [0, 90]);

  const currentSemester = React.useMemo(() => {
    return "Winter 2026 semester";
  }, []);

  return (
    <div className="relative overflow-hidden">
      {/* ---------------------------------------------------------------- */}
      {/* Hero Section (Cinematic Scroll-Driven Parallax)                  */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden px-6 pt-6 sm:pt-10 pb-16 sm:px-10">
        {/* Subtle Campus Dot Grid Texture with Radial Fade */}
        <div className="absolute inset-0 bg-campus-dot-grid mask-radial-fade pointer-events-none -z-10" />

        {/* Ambient Subtle Warmth */}
        <div className="absolute top-[-8%] right-[-5%] w-[500px] h-[500px] bg-kalvium-coral/[0.04] dark:bg-kalvium-coral/[0.05] blur-[140px] rounded-full pointer-events-none -z-10" />
        <div className="absolute bottom-[-10%] left-[10%] w-[500px] h-[300px] bg-kalvium-surface-alt/[0.5] dark:bg-kalvium-dark-surface-alt/[0.3] blur-[140px] rounded-full pointer-events-none -z-10" />

        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 items-center">
          <motion.div style={{ scale: headlineScale, opacity: headlineOpacity, y: headlineY }}>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface px-4 py-1.5 text-xs sm:text-sm text-kalvium-text dark:text-kalvium-dark-text shadow-xs"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-kalvium-success opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-kalvium-success"></span>
              </span>
              <span className="font-semibold text-kalvium-success">{currentSemester}</span>
              <span className="text-kalvium-muted">•</span>
              <span className="text-kalvium-muted">verified by AI and campus staff</span>
            </motion.p>

            <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.5rem)] font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-[1.02]">
              {headlineLines.map((line, i) => (
                <motion.span
                  key={line}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className={`block ${i === 1 ? "text-kalvium-coral" : ""}`}
                >
                  {line}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.6 }}
              className="mt-6 max-w-md text-base sm:text-lg text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed font-normal"
            >
              Every listing is parsed by AI, certified by campus leadership, and matched against your
              personal schedule before it reaches you — so what you save is worth showing up to.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.75 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <MagneticButton href="/register?redirect=%2Fdashboard%2Fstudent&role=STUDENT" icon={<ArrowRight size={16} />}>
                Explore events
              </MagneticButton>
              <MagneticButton href="/register?redirect=%2Fdashboard%2Forganizer&role=ORGANIZER" variant="outline">
                Post an event
              </MagneticButton>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.85 }}
              className="mt-3 text-xs text-kalvium-muted dark:text-kalvium-dark-muted font-normal"
            >
              Already a campus member?{" "}
              <Link href="/login" className="font-semibold text-kalvium-coral hover:underline inline-flex items-center gap-0.5">
                Sign in to your portal →
              </Link>
            </motion.p>

            {/* Mobile Hero Illustration (Simplified, non-layered for clean mobile layout) */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.85 }}
              className="mt-10 block lg:hidden relative"
            >
              {/* Subtle radial glow for dark mode contrast */}
              <div className="absolute inset-0 bg-white/20 dark:bg-white/10 blur-[80px] rounded-full pointer-events-none -z-10" />
              <div className="relative aspect-square sm:aspect-[4/3] w-full max-w-sm mx-auto">
                <Image
                  src="/images/image.png"
                  alt="Illustration of three students looking at a verified campus event notification on a phone."
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain object-center dark:hidden"
                />
                <Image
                  src="/images/imageLight.png"
                  alt="Illustration of three students looking at a verified campus event notification on a phone."
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain object-center hidden dark:block"
                />
              </div>
            </motion.div>
          </motion.div>

          {/* Dominant Character Illustration & Layered Elements (Desktop) */}
          <motion.div style={{ y: cardsY }} className="relative hidden lg:block h-[500px] xl:h-[560px] w-full">
            {/* Ambient Radial Spotlight */}
            <div className="absolute inset-0 bg-kalvium-coral/[0.04] blur-[100px] rounded-full pointer-events-none -z-10" />

            {/* Character Illustration (Transparent PNG) */}
            <div className="relative w-full h-full ml-4 xl:ml-8">
              <Image
                src="/images/image.png"
                alt="Illustration of three students looking at a verified campus event notification on a phone."
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain object-right-bottom drop-shadow-sm dark:hidden"
              />
              <Image
                src="/images/imageLight.png"
                alt="Illustration of three students looking at a verified campus event notification on a phone."
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain object-right-bottom drop-shadow-sm hidden dark:block"
              />
            </div>


          </motion.div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Official Brand Pillars & University Lockup                       */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative px-6 py-10 sm:px-10 border-y border-kalvium-border dark:border-kalvium-dark-border bg-white/70 dark:bg-kalvium-dark-surface/70 backdrop-blur-md">
        <div className="mx-auto max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* 3 Value Pillars from Official Brand Sheet */}
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border">
            <div className="flex items-center gap-3.5 sm:px-4 first:pl-0">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-coral/10 dark:bg-kalvium-coral/15 flex items-center justify-center text-kalvium-coral shrink-0 border border-kalvium-coral/20">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-kalvium-text dark:text-kalvium-dark-text">
                  Discover Events
                </h4>
                <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                  Verified campus calendar
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 sm:px-4">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-coral/10 dark:bg-kalvium-coral/15 flex items-center justify-center text-kalvium-coral shrink-0 border border-kalvium-coral/20">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-kalvium-text dark:text-kalvium-dark-text">
                  Organize Better
                </h4>
                <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                  Clash-free scheduling
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 sm:px-4">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-coral/10 dark:bg-kalvium-coral/15 flex items-center justify-center text-kalvium-coral shrink-0 border border-kalvium-coral/20">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-sans font-bold uppercase tracking-wider text-kalvium-text dark:text-kalvium-dark-text">
                  Belong to More
                </h4>
                <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                  Active student life
                </p>
              </div>
            </div>
          </div>

          {/* Official 'Built for Kalvium' Lockup */}
          <div className="md:col-span-4 flex flex-col items-center md:items-end justify-center pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-kalvium-border dark:border-kalvium-dark-border md:pl-8 text-center md:text-right">
            <div className="text-base sm:text-lg font-bold tracking-tight text-kalvium-text dark:text-kalvium-dark-text leading-tight">
              <span>Built for </span>
              <span className="text-kalvium-coral font-bold">Kalvium.</span>
            </div>
            <div className="w-10 h-0.5 bg-kalvium-coral my-1.5 rounded-full" />
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-sans font-bold text-kalvium-muted dark:text-kalvium-dark-muted">
              A Brighter Campus Together
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Live Upcoming Campus Events                                      */}
      {/* ---------------------------------------------------------------- */}
      <UpcomingEventsPreview />

      {/* ---------------------------------------------------------------- */}
      {/* How CampusHub Works (Open 3-Step Timeline)                       */}
      {/* ---------------------------------------------------------------- */}
      <section
        aria-labelledby="how-it-works-heading"
        className="relative px-6 py-16 sm:py-24 sm:px-10 bg-kalvium-surface-alt/40 dark:bg-kalvium-dark-surface-alt/40 border-b border-kalvium-border dark:border-kalvium-dark-border"
      >
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl mb-14"
          >
            <h2
              id="how-it-works-heading"
              className="font-display text-display-lg font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-[1.08]"
            >
              How CampusHub works
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
              Getting an event from idea to everyone&apos;s calendar takes three simple steps.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {steps.map((step, idx) => (
              <motion.div
                key={step.number}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative flex flex-col"
              >
                <div className="relative flex items-center mb-6">
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border shadow-soft-xs text-kalvium-coral">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                    <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-kalvium-coral text-white text-[11px] font-bold">
                      {step.number}
                    </span>
                  </div>

                  {idx < steps.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="hidden md:block absolute left-14 right-[-2.5rem] lg:right-[-3rem] top-1/2 -translate-y-1/2 h-px bg-kalvium-border dark:bg-kalvium-dark-border"
                    />
                  )}
                </div>

                <h3 className="font-sans text-lg font-bold text-kalvium-text dark:text-kalvium-dark-text leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2 max-w-[38ch] text-sm text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                  {step.detail}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Built for Everyone on Campus (Asymmetric Role Bento)             */}
      {/* ---------------------------------------------------------------- */}
      <section
        aria-labelledby="roles-heading"
        className="relative px-6 py-16 sm:py-24 sm:px-10 border-b border-kalvium-border dark:border-kalvium-dark-border"
      >
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl mb-12"
          >
            <h2
              id="roles-heading"
              className="font-display text-display-lg font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-[1.08]"
            >
              Built for everyone on campus
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
              Whether you&apos;re looking for something to attend, hosting a club night, or approving campus venues.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Anchor Tile: Students */}
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col justify-between rounded-3xl bg-kalvium-coral-tint/70 dark:bg-kalvium-dark-coral-tint border border-kalvium-coral/20 dark:border-kalvium-coral/25 p-8 sm:p-10 shadow-kalvium"
            >
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white dark:bg-kalvium-dark-surface text-kalvium-coral border border-kalvium-coral/20 mb-6">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </div>

                <p className="text-xs font-semibold uppercase tracking-wider text-kalvium-coral mb-2">
                  For students
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-kalvium-text dark:text-kalvium-dark-text leading-[1.08] max-w-md">
                  Spend less time hunting, more time showing up.
                </h3>
                <p className="mt-3 max-w-md text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                  Skip scattered group chats and outdated posters. Every event you see is real, confirmed, and checked against the rest of your week.
                </p>

                <ul className="mt-7 space-y-3 text-sm font-medium text-kalvium-text dark:text-kalvium-dark-text">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Only staff-verified campus events appear in your feed</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Save events straight to your personal schedule</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Automatic warnings before you accidentally double-book</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-kalvium-coral/15 flex flex-wrap items-center justify-between gap-4">
                <Link
                  href="/register?redirect=%2Fdashboard%2Fstudent&role=STUDENT"
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition-colors shadow-xs active:scale-[0.98]"
                >
                  <span>Explore student portal</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <CampusVerifiedBadge size="sm" />
              </div>
            </motion.article>

            {/* Stacked Right Column: Club Organizers & Campus Staff */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <motion.article
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border p-7 sm:p-8 shadow-kalvium"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border">
                    <PenTool className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-kalvium-muted dark:text-kalvium-dark-muted">
                    For club organizers
                  </p>
                </div>

                <h3 className="font-sans text-xl font-bold text-kalvium-text dark:text-kalvium-dark-text leading-snug">
                  Turn a poster into a published event.
                </h3>

                <ul className="mt-4 space-y-2.5 text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Upload a flyer or enter event details directly</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>See your approval status and updates in one place</span>
                  </li>
                </ul>

                <Link
                  href="/register?redirect=%2Fdashboard%2Forganizer&role=ORGANIZER"
                  className="mt-auto pt-6 inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-kalvium-coral hover:underline"
                >
                  <span>Post an event</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </motion.article>

              <motion.article
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border p-7 sm:p-8 shadow-kalvium"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-kalvium-muted dark:text-kalvium-dark-muted">
                    For campus staff
                  </p>
                </div>

                <h3 className="font-sans text-xl font-bold text-kalvium-text dark:text-kalvium-dark-text leading-snug">
                  Approve listings with confidence.
                </h3>

                <ul className="mt-4 space-y-2.5 text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Review submitted flyers alongside event details</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Keep campus rooms and timings conflict-free</span>
                  </li>
                </ul>

                <Link
                  href="/register?redirect=%2Fdashboard%2Fmanager&role=CAMPUS_MANAGER"
                  className="mt-auto pt-6 inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-kalvium-coral hover:underline"
                >
                  <span>Open staff portal</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </motion.article>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Campus Life Photo Spread                                         */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="campus-life-heading" className="relative px-6 py-16 sm:py-24 sm:px-10">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl mb-12"
          >
            <h2
              id="campus-life-heading"
              className="font-display text-display-lg font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-[1.08]"
            >
              Where student life actually happens.
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
              From packed auditorium talks and late-night build sprints to open-air music evenings — discover what brings campus together.
            </p>
          </motion.div>

          {/* Large Photographic Spread */}
          <div className="relative h-[340px] sm:h-[440px] rounded-3xl overflow-hidden border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium group">
            <Image
              src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1600&auto=format&fit=crop&q=85"
              alt="University students collaborating in a modern campus auditorium"
              fill
              sizes="(max-width: 1200px) 100vw, 1200px"
              className="object-cover object-center transition-transform duration-700 ease-editorial group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#17140F]/85 via-[#17140F]/35 to-transparent pointer-events-none" />

            {/* Subtle Location Pills */}
            <div className="absolute top-5 left-5 z-10 hidden sm:flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-kalvium-dark-surface/95 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border/50">
                <MapPin size={13} className="text-kalvium-coral" aria-hidden="true" />
                <span>Innovation Quad</span>
              </span>
              <span className="rounded-full bg-[#17140F]/60 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-white border border-white/15">
                Auditorium A
              </span>
            </div>

            <div className="absolute bottom-6 left-6 right-6 z-10 text-white">
              <div className="max-w-xl">
                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-[1.1]">
                  The best moments of campus happen in person.
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-white/85 leading-relaxed">
                  No cancelled surprise meetups. No double-booked halls. Every event is confirmed before you make plans to go.
                </p>
              </div>
            </div>
          </div>

          {/* Three Open Editorial Columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-kalvium-border dark:divide-kalvium-dark-border mt-10 pt-4">
            <div className="py-6 md:py-2 md:pr-8">
              <h4 className="font-sans text-base font-bold text-kalvium-text dark:text-kalvium-dark-text">
                Keynotes &amp; Tech Symposiums
              </h4>
              <p className="mt-2 text-sm text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                Hackathons, hands-on workshops, and guest talks confirmed directly with campus departments.
              </p>
            </div>

            <div className="py-6 md:py-2 md:px-8">
              <h4 className="font-sans text-base font-bold text-kalvium-text dark:text-kalvium-dark-text">
                Cultural &amp; Performing Arts
              </h4>
              <p className="mt-2 text-sm text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                Live music nights, stage productions, and annual celebrations with reserved campus venues.
              </p>
            </div>

            <div className="py-6 md:py-2 md:pl-8">
              <h4 className="font-sans text-base font-bold text-kalvium-text dark:text-kalvium-dark-text">
                Student Societies &amp; Chapters
              </h4>
              <p className="mt-2 text-sm text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                Club fairs, design circles, and peer meetups connecting students across every batch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Trust Callout                                                    */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative px-6 py-14 sm:px-10 border-t border-kalvium-border dark:border-kalvium-dark-border">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <CampusVerifiedBadge size="lg" animate />
            <p className="max-w-md text-sm text-kalvium-muted dark:text-kalvium-dark-muted font-normal leading-relaxed">
              AI makes event creation faster. A human check makes it trustworthy. Never miss what matters on campus.
            </p>
          </div>
          <MagneticButton href="/register?redirect=%2Fdashboard%2Fstudent&role=STUDENT">
            Start Exploring
          </MagneticButton>
        </div>
      </section>
    </div>
  );
}
