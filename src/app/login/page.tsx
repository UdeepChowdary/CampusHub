"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  PenTool,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { useAuth, getDashboardRoute } from "@/context/AuthContext";
import { isSafeRedirectUrl } from "@/lib/safe-redirect";
import CampusHubLogo from "@/components/CampusHubLogo";
import ThemeToggle from "@/components/ThemeToggle";

const campusBenefits = [
  "Discover staff-verified campus events",
  "Save gatherings straight to your schedule",
  "Automatic warnings before time clashes",
  "Submit club posters for quick approval",
  "Keep your campus calendar in one place",
];

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function LoginContent() {
  const { loginWithGoogle, user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const redirectParam = searchParams.get("redirect");
  const roleParam = searchParams.get("role")?.toUpperCase();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      if (redirectParam && isSafeRedirectUrl(redirectParam)) {
        const isManagerTarget = redirectParam.includes("/manager") && user.role !== "CAMPUS_MANAGER";
        const isOrganizerTarget =
          redirectParam.includes("/organizer") && user.role !== "ORGANIZER" && user.role !== "CAMPUS_MANAGER";
        if (!isManagerTarget && !isOrganizerTarget) {
          router.replace(redirectParam);
          return;
        }
      }
      router.replace(getDashboardRoute(user.role));
    }
  }, [user, authLoading, router, redirectParam]);

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setError(null);
    const res = await loginWithGoogle(roleParam);
    setSubmitting(false);

    if (res.success) {
      if (redirectParam && isSafeRedirectUrl(redirectParam)) {
        const userRole = res.role;
        const isManagerTarget = redirectParam.includes("/manager") && userRole !== "CAMPUS_MANAGER";
        const isOrganizerTarget =
          redirectParam.includes("/organizer") && userRole !== "ORGANIZER" && userRole !== "CAMPUS_MANAGER";
        if (!isManagerTarget && !isOrganizerTarget) {
          router.push(redirectParam);
          return;
        }
      }
      router.push(getDashboardRoute(res.role));
    } else {
      setError(res.error || "Sign-in failed. Please try again with your Kalvium Google account.");
    }
  };

  const portalContext =
    redirectParam?.includes("/manager") || roleParam === "CAMPUS_MANAGER"
      ? {
          label: "Campus Staff Portal",
          icon: ShieldCheck,
        }
      : redirectParam?.includes("/organizer") || roleParam === "ORGANIZER"
      ? {
          label: "Organizer Portal",
          icon: PenTool,
        }
      : redirectParam?.includes("/student") || roleParam === "STUDENT"
      ? {
          label: "Student Portal",
          icon: GraduationCap,
        }
      : null;

  return (
    <div className="min-h-[100dvh] grid grid-cols-1 lg:grid-cols-2 bg-kalvium-bg dark:bg-kalvium-dark-bg">
      {/* ---------------------------------------------------------------- */}
      {/* Left Brand Showcase Panel (Warm Charcoal Architectural Grid)     */}
      {/* ---------------------------------------------------------------- */}
      <aside
        aria-label="About CampusHub"
        className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#17140F] text-[#FAF6F0] px-12 xl:px-16 py-12 border-r border-[#2E2922]"
      >
        {/* Subtle Warm Architectural Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(250, 246, 240, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(250, 246, 240, 0.05) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* Soft Warm Radial Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 60% at 30% 35%, rgba(212, 74, 50, 0.09) 0%, transparent 65%), radial-gradient(ellipse 100% 100% at 50% 50%, transparent 45%, rgba(23, 20, 15, 0.8) 100%)",
          }}
        />

        {/* Top Brand Mark */}
        <div className="relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-kalvium-coral rounded-lg"
          >
            <Image
              src="/brand/campus-hub-header-dark.png?v=2"
              alt="CampusHub"
              width={400}
              height={100}
              className="w-44 h-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              priority
            />
          </Link>
        </div>

        {/* Center Headline & Benefits Checklist */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 max-w-md my-auto py-12"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D44A32] mb-4">
            Winter 2026 Semester
          </p>
          <h1 className="font-sans text-3xl xl:text-[2.25rem] font-bold tracking-tight text-[#FAF6F0] leading-[1.16]">
            One place for everything happening on campus.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#A8A196] leading-relaxed">
            Your verified feed of talks, workshops, and club gatherings across Kalvium.
          </p>

          <ul className="mt-9 space-y-4">
            {campusBenefits.map((benefit, idx) => (
              <motion.li
                key={benefit}
                initial={prefersReducedMotion ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : 0.12 + idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex items-center gap-3 text-[15px] text-[#FAF6F0]/90 font-medium"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D44A32]/15 text-[#D44A32]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{benefit}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Bottom Attribution */}
        <div className="relative z-10 flex items-center justify-between text-xs text-[#A8A196] pt-6 border-t border-[#2E2922]">
          <span>
            Built for <span className="text-[#FAF6F0] font-semibold">Kalvium</span>
          </span>
          <span>A brighter campus together</span>
        </div>
      </aside>

      {/* ---------------------------------------------------------------- */}
      {/* Right Sign-In Panel (Google Only, Clean Dotted Surface)          */}
      {/* ---------------------------------------------------------------- */}
      <main className="relative flex flex-col justify-between min-h-[100dvh] bg-white dark:bg-kalvium-dark-surface px-6 py-6 sm:px-10 sm:py-8">
        {/* Subtle Dot Grid Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-campus-dot-grid mask-radial-fade opacity-70"
        />

        {/* Top Bar: Back Home & Theme Toggle */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-3 rounded-full text-sm font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <ThemeToggle />
        </div>

        {/* Center Sign-In Block */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-10 sm:py-12">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[380px] text-center"
          >
            {/* Brand Lockup */}
            <div className="flex justify-center mb-10">
              <CampusHubLogo size="lg" />
            </div>

            {authLoading ? (
              <div className="space-y-4 py-4" aria-label="Checking session">
                <div className="mx-auto h-7 w-52 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                <div className="mx-auto h-4 w-64 rounded-md bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                <div className="mt-6 h-12 w-full rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
              </div>
            ) : user ? (
              <div className="rounded-3xl bg-kalvium-bg dark:bg-kalvium-dark-bg border border-kalvium-border dark:border-kalvium-dark-border p-7 space-y-5 shadow-kalvium-sm">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral border border-kalvium-coral/20">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-sans text-xl font-bold text-kalvium-text dark:text-kalvium-dark-text">
                    You&apos;re already signed in
                  </h2>
                  <p className="mt-1.5 text-sm text-kalvium-muted dark:text-kalvium-dark-muted break-all">
                    {user.email}
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 pt-1">
                  <Link
                    href={getDashboardRoute(user.role)}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] w-full rounded-xl bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition-colors active:scale-[0.98]"
                  >
                    <span>Go to dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="inline-flex items-center justify-center min-h-[44px] w-full rounded-xl border border-kalvium-border dark:border-kalvium-dark-border text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:bg-kalvium-surface-alt dark:hover:bg-kalvium-dark-surface-alt transition-colors active:scale-[0.98]"
                  >
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <>
                {portalContext && (
                  <div className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint border border-kalvium-coral/20 px-3.5 py-1 text-xs font-semibold text-kalvium-coral">
                    <portalContext.icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{portalContext.label}</span>
                  </div>
                )}

                <h2 className="font-display text-4xl sm:text-[2.6rem] font-bold tracking-tight text-kalvium-text dark:text-kalvium-dark-text leading-[1.08]">
                  Welcome to CampusHub
                </h2>
                <p className="mt-2.5 text-sm sm:text-[15px] text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                  Sign in with your Kalvium Google account to continue.
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-6 flex items-start gap-2.5 rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint border border-kalvium-coral/30 px-4 py-3 text-left text-xs sm:text-sm text-kalvium-coral leading-relaxed"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={submitting}
                  className="mt-7 w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#17140F] hover:bg-[#2A261F] dark:bg-[#FAF6F0] dark:hover:bg-[#F0ECE3] text-[#FAF6F0] dark:text-[#17140F] text-sm font-semibold inline-flex items-center justify-center gap-3 shadow-soft-sm transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-kalvium-coral focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-kalvium-dark-surface"
                >
                  <GoogleMark />
                  <span>{submitting ? "Opening Google sign-in..." : "Continue with Google"}</span>
                </button>

                <p className="mt-5 text-xs text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                  By continuing, you agree to our{" "}
                  <Link
                    href="/terms"
                    className="font-medium text-kalvium-text dark:text-kalvium-dark-text underline underline-offset-2 hover:text-kalvium-coral transition-colors"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-medium text-kalvium-text dark:text-kalvium-dark-text underline underline-offset-2 hover:text-kalvium-coral transition-colors"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>

                {/* Mobile Compact Value Summary */}
                <div className="lg:hidden mt-10 pt-8 border-t border-kalvium-border dark:border-kalvium-dark-border text-left">
                  <p className="text-xs font-semibold uppercase tracking-wider text-kalvium-coral mb-3">
                    Inside CampusHub
                  </p>
                  <ul className="space-y-2.5 text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                    {campusBenefits.slice(0, 3).map((benefit) => (
                      <li key={benefit} className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-kalvium-coral" aria-hidden="true" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </motion.div>
        </div>

        {/* Bottom Subtle Institutional Note */}
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-kalvium-muted dark:text-kalvium-dark-muted pt-4">
          <span>Use your @kalvium.community or @kalvium.com account.</span>
          <Link
            href="/contact"
            className="font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-coral transition-colors"
          >
            Need access help?
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] grid grid-cols-1 lg:grid-cols-2 bg-kalvium-bg dark:bg-kalvium-dark-bg">
          <div className="hidden lg:block bg-[#17140F]" />
          <div className="flex items-center justify-center bg-white dark:bg-kalvium-dark-surface p-8">
            <div className="w-full max-w-[380px] space-y-4">
              <div className="mx-auto h-10 w-44 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
              <div className="mx-auto h-7 w-52 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
              <div className="h-12 w-full rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
            </div>
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
