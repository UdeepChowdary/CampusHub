"use client";

import React, { useState, useEffect, Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  Clock,
  MapPin,
  AlertTriangle,
  Compass,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  PenTool,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Trash2,
  Plus,
  GraduationCap,
  Users,
  Award,
  Trophy,
  ExternalLink,
  Edit3,
  Image as ImageIcon,
} from "lucide-react";
import CampusVerifiedBadge from "@/components/CampusVerifiedBadge";
import CreateEventStudio from "@/components/CreateEventStudio";
import ManualEventForm from "@/components/ManualEventForm";
import UploadCertificateModal from "@/components/UploadCertificateModal";
import { useAuth, getDashboardRoute } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { getTimeGreeting } from "@/lib/time";

const EditEventModal = dynamic(() => import("@/components/EditEventModal"), { ssr: false });

type TabType = "AGENDA" | "ENROLLED" | "ACHIEVEMENTS" | "REQUESTS" | "CREATE_AI" | "CREATE_MANUAL";

function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-5 flex items-center justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="h-3.5 w-20 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
            <div className="h-3 w-1/3 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
          </div>
          <div className="h-9 w-9 rounded-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse shrink-0" />
        </div>
      ))}
    </div>
  );
}

function StudentDashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<TabType>("AGENDA");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editModalEvent, setEditModalEvent] = useState<any | null>(null);

  const [agendaData, setAgendaData] = useState<any>(null);
  const [agendaLoading, setAgendaLoading] = useState(true);

  const [enrolledEvents, setEnrolledEvents] = useState<any[]>([]);
  const [enrolledLoading, setEnrolledLoading] = useState(true);

  const [participationsData, setParticipationsData] = useState<any>(null);
  const [participationsLoading, setParticipationsLoading] = useState(false);

  const [certModalOpen, setCertModalOpen] = useState(false);
  const [selectedCertEvent, setSelectedCertEvent] = useState<{
    id: string;
    title: string;
    date?: string;
    venue?: string;
  } | null>(null);

  const [requestsData, setRequestsData] = useState<any>(null);
  const [requestsLoading, setRequestsLoading] = useState(true);

  const handleTabChange = (newTab: TabType) => {
    setActiveTab(newTab);
    if (newTab === "AGENDA") {
      router.replace("/dashboard/student", { scroll: false });
    } else if (newTab === "ENROLLED") {
      router.replace("/dashboard/student?tab=enrolled", { scroll: false });
    } else if (newTab === "ACHIEVEMENTS") {
      router.replace("/dashboard/student?tab=achievements", { scroll: false });
      fetchStudentParticipations();
    } else if (newTab === "REQUESTS") {
      router.replace("/dashboard/student?tab=requests", { scroll: false });
    } else if (newTab === "CREATE_AI") {
      router.replace("/dashboard/student?tab=create", { scroll: false });
    } else if (newTab === "CREATE_MANUAL") {
      router.replace("/dashboard/student?tab=create_manual", { scroll: false });
    }
  };

  useEffect(() => {
    const tabParam = searchParams.get("tab")?.toLowerCase();
    if (tabParam === "create" || tabParam === "create_ai") {
      setActiveTab("CREATE_AI");
    } else if (tabParam === "create_manual") {
      setActiveTab("CREATE_MANUAL");
    } else if (tabParam === "enrolled") {
      setActiveTab("ENROLLED");
    } else if (tabParam === "achievements") {
      setActiveTab("ACHIEVEMENTS");
      fetchStudentParticipations();
    } else if (tabParam === "requests") {
      setActiveTab("REQUESTS");
    } else {
      setActiveTab("AGENDA");
    }
  }, [searchParams]);

  useEffect(() => {
    if (!authLoading && user && user.role?.toUpperCase() !== "STUDENT") {
      router.replace(getDashboardRoute(user.role));
    } else if (!authLoading && !user) {
      router.replace("/login?redirect=/dashboard/student");
    }
  }, [user, authLoading, router]);

  const fetchAgenda = async () => {
    setAgendaLoading(true);
    try {
      const res = await fetch("/api/saved", { cache: "no-store" });
      if (res.ok) {
        setAgendaData(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch student saved events:", e);
    } finally {
      setAgendaLoading(false);
    }
  };

  const fetchEnrolledEvents = async () => {
    setEnrolledLoading(true);
    try {
      const res = await fetch("/api/student/enrolled", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setEnrolledEvents(json.enrolledEvents || []);
      }
    } catch (e) {
      console.error("Failed to fetch enrolled events:", e);
    } finally {
      setEnrolledLoading(false);
    }
  };

  const fetchStudentParticipations = async () => {
    setParticipationsLoading(true);
    try {
      const res = await fetch("/api/student/participations", { cache: "no-store" });
      if (res.ok) {
        setParticipationsData(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch student participations:", e);
    } finally {
      setParticipationsLoading(false);
    }
  };

  const handleWithdrawEnrollment = async (eventId: string) => {
    try {
      const res = await fetch(`/api/events/${eventId}/apply`, { method: "DELETE" });
      if (res.ok) {
        success("Your application has been withdrawn.");
        fetchEnrolledEvents();
      } else {
        const err = await res.json();
        error(err.error || "Failed to withdraw enrollment.");
      }
    } catch {
      error("Network error while withdrawing.");
    }
  };

  const fetchRequests = async () => {
    setRequestsLoading(true);
    try {
      const res = await fetch("/api/organizer/events", { cache: "no-store" });
      if (res.ok) {
        setRequestsData(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch student event requests:", e);
    } finally {
      setRequestsLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role?.toUpperCase() !== "STUDENT") return;
    fetchAgenda();
    fetchEnrolledEvents();
    fetchRequests();
  }, [user]);

  const handleDeleteRequest = async (eventId: string) => {
    if (confirmDeleteId !== eventId) {
      setConfirmDeleteId(eventId);
      return;
    }
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/organizer/events/${eventId}`, { method: "DELETE" });
      if (res.ok) {
        success("Event request withdrawn.");
        fetchRequests();
      } else {
        const err = await res.json();
        error(err.error || "Could not withdraw this request.");
      }
    } catch {
      error("Network error while withdrawing the request.");
    }
  };

  if (authLoading || (user && user.role?.toUpperCase() !== "STUDENT")) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
          <div className="h-4 w-80 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        </div>
        <div className="h-24 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <ListSkeleton count={3} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-sm">
          <div className="w-12 h-12 rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text mb-2">
            Student portal
          </h2>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mb-6 leading-relaxed">
            Sign in with your Kalvium Google account to view your saved events, enrollments, and proposals.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/login?redirect=/dashboard/student"
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center px-5 py-2.5 bg-kalvium-coral hover:bg-kalvium-coral-hover text-white rounded-full text-sm font-semibold transition active:scale-[0.98]"
            >
              Sign in
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center px-5 py-2.5 border border-kalvium-border dark:border-kalvium-dark-border hover:bg-kalvium-surface-alt dark:hover:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text rounded-full text-sm font-medium transition"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const conflictsCount = agendaData?.conflictsCount || 0;
  const savedEvents = agendaData?.events || [];
  const upcomingSavedEvents = savedEvents.filter((ev: any) => !ev.isPast && ev.dateCategory !== "PAST");
  const pastSavedEvents = savedEvents.filter((ev: any) => ev.isPast || ev.dateCategory === "PAST");
  const startingSoonCount = upcomingSavedEvents.filter((e: any) => e.isStartingSoon).length;
  const startingSoonEvent = upcomingSavedEvents.find((e: any) => e.isStartingSoon);

  const requestStats = requestsData?.stats || { total: 0, pending: 0, approved: 0, declined: 0 };
  const requestedEvents = requestsData?.events || [];
  const isCreateTab = activeTab === "CREATE_AI" || activeTab === "CREATE_MANUAL";

  const tabs: Array<{ key: TabType; label: string; count?: number; isActive: boolean }> = [
    { key: "AGENDA", label: "Agenda", count: upcomingSavedEvents.length, isActive: activeTab === "AGENDA" },
    { key: "ENROLLED", label: "Enrollments", count: enrolledEvents.length, isActive: activeTab === "ENROLLED" },
    {
      key: "ACHIEVEMENTS",
      label: "Certificates",
      count: participationsData?.stats?.totalCertificates || 0,
      isActive: activeTab === "ACHIEVEMENTS",
    },
    { key: "REQUESTS", label: "Requests", count: requestedEvents.length, isActive: activeTab === "REQUESTS" },
    { key: "CREATE_AI", label: "Propose event", isActive: isCreateTab },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-kalvium-text dark:text-kalvium-dark-text">
            {getTimeGreeting()}, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1">
            Your saved campus schedule, registrations, and event proposals.
          </p>
        </div>

        {!isCreateTab && (
          <button
            type="button"
            onClick={() => handleTabChange("CREATE_AI")}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98] shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Request an event</span>
          </button>
        )}
      </header>

      {/* Clean Underline Tab Navigation */}
      <nav
        aria-label="Student portal sections"
        className="flex items-center gap-6 border-b border-kalvium-border dark:border-kalvium-dark-border mb-8 overflow-x-auto no-scrollbar"
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => handleTabChange(t.key)}
            aria-current={t.isActive ? "page" : undefined}
            className={`relative pb-3.5 text-sm whitespace-nowrap transition-colors flex items-center gap-2 shrink-0 ${
              t.isActive
                ? "font-semibold text-kalvium-text dark:text-kalvium-dark-text"
                : "font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
            }`}
          >
            <span>{t.label}</span>
            {typeof t.count === "number" && t.count > 0 && (
              <span
                className={`tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                  t.isActive
                    ? "bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral"
                    : "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted dark:text-kalvium-dark-muted"
                }`}
              >
                {t.count}
              </span>
            )}
            {t.isActive && (
              <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-kalvium-coral" />
            )}
          </button>
        ))}
      </nav>

      {/* ---------------------------------------------------------------- */}
      {/* TAB 1: AGENDA                                                    */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "AGENDA" && (
        <div className="space-y-8 animate-fade-in">
          {/* Unified Hairline-Divided Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">
                Upcoming saved
              </p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-text dark:text-kalvium-dark-text">
                  {upcomingSavedEvents.length}
                </span>
                <span className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                  of {savedEvents.length} total
                </span>
              </div>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">
                Starting soon
              </p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span
                  className={`font-sans text-2xl sm:text-3xl font-bold tabular-nums ${
                    startingSoonCount > 0 ? "text-kalvium-coral" : "text-kalvium-text dark:text-kalvium-dark-text"
                  }`}
                >
                  {startingSoonCount}
                </span>
                <span className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">within 24 hours</span>
              </div>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">
                Schedule conflicts
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-text dark:text-kalvium-dark-text">
                    {conflictsCount}
                  </span>
                  <span className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                    {conflictsCount === 1 ? "overlap" : "overlaps"}
                  </span>
                </div>
                {conflictsCount > 0 && (
                  <Link
                    href="/schedule"
                    className="text-xs font-semibold text-kalvium-coral hover:underline whitespace-nowrap"
                  >
                    Review
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Starting Soon Quiet Notice */}
          {startingSoonEvent && (
            <div className="rounded-2xl bg-kalvium-coral-tint/60 dark:bg-kalvium-dark-coral-tint border border-kalvium-coral/20 border-l-4 border-l-kalvium-coral p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xs font-semibold text-kalvium-coral">Starting soon</span>
                  <CampusVerifiedBadge size="sm" />
                </div>
                <h2 className="font-sans text-lg sm:text-xl font-bold text-kalvium-text dark:text-kalvium-dark-text truncate">
                  {startingSoonEvent.title}
                </h2>
                <p className="text-xs sm:text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                  <span className="font-medium text-kalvium-coral">{startingSoonEvent.countdown}</span>
                  {" · "}
                  {startingSoonEvent.startTime} – {startingSoonEvent.endTime}
                  {" · "}
                  {startingSoonEvent.venue}
                </p>
              </div>

              <Link
                href={`/events/${startingSoonEvent.id}`}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98] shrink-0 self-start sm:self-auto"
              >
                <span>View details</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* Main 2-Column Agenda Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                  Upcoming saved events
                </h2>
                <Link href="/schedule" className="text-xs font-semibold text-kalvium-coral hover:underline">
                  Open full schedule
                </Link>
              </div>

              {agendaLoading ? (
                <ListSkeleton count={3} />
              ) : upcomingSavedEvents.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-center">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted">
                    <Calendar className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                    No upcoming events saved yet
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-kalvium-muted dark:text-kalvium-dark-muted max-w-sm mx-auto">
                    Browse verified campus events and save the ones you want to attend.
                  </p>
                  <Link
                    href="/events"
                    className="mt-5 inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98]"
                  >
                    <Compass className="w-4 h-4" aria-hidden="true" />
                    <span>Browse events</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
                  {upcomingSavedEvents.slice(0, 6).map((ev: any) => (
                    <Link
                      key={ev.id}
                      href={`/events/${ev.id}`}
                      className="group p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-kalvium-surface-alt/50 dark:hover:bg-kalvium-dark-surface-alt/40 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-[11px] font-medium text-kalvium-coral">
                            {ev.category}
                          </span>
                          {ev.hasClash && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kalvium-warning bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint px-2 py-0.5 rounded-md">
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              <span>Time clash</span>
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-[15px] font-semibold text-kalvium-text dark:text-kalvium-dark-text group-hover:text-kalvium-coral transition-colors truncate">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted mt-1">
                          {ev.countdown} · {ev.venue}
                        </p>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-kalvium-muted group-hover:text-kalvium-coral group-hover:translate-x-0.5 transition-all shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              )}

              {/* Past Saved Events */}
              {pastSavedEvents.length > 0 && (
                <div className="pt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-kalvium-muted dark:text-kalvium-dark-muted">
                      Past events ({pastSavedEvents.length})
                    </h3>
                  </div>

                  <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-kalvium-surface-alt/30 dark:bg-kalvium-dark-surface/40 overflow-hidden">
                    {pastSavedEvents.slice(0, 5).map((ev: any) => (
                      <Link
                        key={ev.id}
                        href={`/events/${ev.id}`}
                        className="group p-4 flex items-center justify-between gap-4 hover:bg-white/70 dark:hover:bg-kalvium-dark-surface transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-medium text-kalvium-text dark:text-kalvium-dark-text group-hover:text-kalvium-coral transition-colors truncate">
                            {ev.title}
                          </h4>
                          <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                            {ev.endDate && ev.endDate !== ev.date ? `${ev.date} to ${ev.endDate}` : ev.date}
                            {" · "}
                            {ev.venue}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-kalvium-muted shrink-0">Concluded</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar: Calm Utility Stack */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="p-6 rounded-2xl bg-kalvium-surface-alt/60 dark:bg-kalvium-dark-surface-alt/50 border border-kalvium-border dark:border-kalvium-dark-border space-y-3">
                <h3 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                  Have an event idea?
                </h3>
                <p className="text-xs sm:text-sm text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                  Share a poster or fill in the basics for a study jam, workshop, or club meetup. Campus staff will review and publish it.
                </p>
                <button
                  type="button"
                  onClick={() => handleTabChange("CREATE_AI")}
                  className="pt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-kalvium-coral hover:underline"
                >
                  <span>Start a proposal</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border divide-y divide-kalvium-border dark:divide-kalvium-dark-border overflow-hidden">
                <Link
                  href="/schedule"
                  className="group flex items-center justify-between px-5 py-4 text-sm font-medium text-kalvium-text dark:text-kalvium-dark-text hover:bg-kalvium-surface-alt/50 dark:hover:bg-kalvium-dark-surface-alt/40 transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-kalvium-coral" aria-hidden="true" />
                    <span>Calendar schedule</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-kalvium-muted group-hover:text-kalvium-coral group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
                </Link>
                <Link
                  href="/events"
                  className="group flex items-center justify-between px-5 py-4 text-sm font-medium text-kalvium-text dark:text-kalvium-dark-text hover:bg-kalvium-surface-alt/50 dark:hover:bg-kalvium-dark-surface-alt/40 transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <Compass className="w-4 h-4 text-kalvium-coral" aria-hidden="true" />
                    <span>Explore all events</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-kalvium-muted group-hover:text-kalvium-coral group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 2: ENROLLMENTS                                               */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "ENROLLED" && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-lg font-bold text-kalvium-text dark:text-kalvium-dark-text">
                My enrollments
              </h2>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                Events you&apos;ve registered for. Organizers and staff can see your confirmed spot.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchEnrolledEvents}
              disabled={enrolledLoading}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-coral text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text transition disabled:opacity-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${enrolledLoading ? "animate-spin text-kalvium-coral" : ""}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Total enrolled</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-text dark:text-kalvium-dark-text">
                {enrolledEvents.length}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Upcoming</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-coral">
                {enrolledEvents.filter((e) => !e.isPast).length}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Completed</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-text dark:text-kalvium-dark-text">
                {enrolledEvents.filter((e) => e.isPast).length}
              </p>
            </div>
          </div>

          {enrolledLoading ? (
            <ListSkeleton count={3} />
          ) : enrolledEvents.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-center">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral flex items-center justify-center mx-auto mb-3">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                No event registrations yet
              </h3>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted max-w-sm mx-auto mt-1.5 mb-5">
                When you register for a campus event, your confirmed spot and certificate options will appear here.
              </p>
              <Link
                href="/events"
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98]"
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Explore events</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
              {enrolledEvents.map((ev: any) => (
                <div
                  key={ev.id}
                  className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-kalvium-surface-alt/30 dark:hover:bg-kalvium-dark-surface-alt/30 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] font-semibold text-kalvium-coral">{ev.category}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kalvium-success bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint px-2 py-0.5 rounded-md">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        <span>Registered</span>
                      </span>
                      {ev.isPast && (
                        <span className="text-[11px] font-medium text-kalvium-muted bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt px-2 py-0.5 rounded-md">
                          Past
                        </span>
                      )}
                    </div>

                    <Link href={`/events/${ev.id}`}>
                      <h3 className="text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:text-kalvium-coral transition-colors truncate">
                        {ev.title}
                      </h3>
                    </Link>

                    <div className="flex items-center gap-x-3 gap-y-1 text-xs text-kalvium-muted dark:text-kalvium-dark-muted flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {ev.endDate && ev.endDate !== ev.date ? `${ev.date} to ${ev.endDate}` : ev.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {ev.startTime} – {ev.endTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {ev.venue}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        {ev.enrolledCount || 1} attending
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCertEvent({
                          id: ev.id,
                          title: ev.title,
                          date: ev.date,
                          venue: ev.venue,
                        });
                        setCertModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral hover:bg-kalvium-coral hover:text-white text-xs font-semibold transition active:scale-[0.98]"
                    >
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Certificate</span>
                    </button>

                    <Link
                      href={`/events/${ev.id}`}
                      className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:text-kalvium-coral transition"
                    >
                      <span>View</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleWithdrawEnrollment(ev.id)}
                      title="Withdraw registration"
                      aria-label={`Withdraw from ${ev.title}`}
                      className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] p-2 rounded-full border border-kalvium-border dark:border-kalvium-dark-border text-kalvium-muted hover:text-kalvium-coral hover:border-kalvium-coral/40 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 3: CERTIFICATES & AWARDS                                     */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "ACHIEVEMENTS" && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-lg font-bold text-kalvium-text dark:text-kalvium-dark-text">
                Certificates &amp; awards
              </h2>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                Participation certificates, hackathon wins, and team entries from campus events.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchStudentParticipations}
              disabled={participationsLoading}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-coral text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text transition disabled:opacity-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${participationsLoading ? "animate-spin text-kalvium-coral" : ""}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Certificates earned</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-text dark:text-kalvium-dark-text">
                {participationsData?.stats?.totalCertificates || 0}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Prizes &amp; awards</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-warning">
                {participationsData?.stats?.awardsCount || 0}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Team entries</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-coral">
                {participationsData?.stats?.teamProjectsCount || 0}
              </p>
            </div>
          </div>

          {participationsLoading ? (
            <ListSkeleton count={2} />
          ) : !participationsData?.participations || participationsData.participations.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-center">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                No certificates uploaded yet
              </h3>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted max-w-sm mx-auto mt-1.5 mb-5 leading-relaxed">
                Upload certificates, award photos, or project links from any event you&apos;ve enrolled in.
              </p>
              <button
                type="button"
                onClick={() => handleTabChange("ENROLLED")}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98]"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Go to enrollments</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {participationsData.participations.map((part: any) => (
                <article
                  key={part.id}
                  className="p-5 rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {part.awardPhotoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={part.awardPhotoUrl}
                            alt={part.awardTitle || part.eventTitle}
                            className="w-12 h-12 rounded-xl object-cover border border-kalvium-border dark:border-kalvium-dark-border shrink-0"
                          />
                        ) : part.hasWonPrize ? (
                          <div className="w-12 h-12 rounded-xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning flex items-center justify-center shrink-0">
                            <Trophy size={20} aria-hidden="true" />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success flex items-center justify-center shrink-0">
                            <Award size={20} aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          {part.hasWonPrize && (
                            <span className="inline-block text-[11px] font-semibold text-kalvium-warning mb-0.5">
                              {part.awardTitle || "Award winner"}
                            </span>
                          )}
                          <h4 className="font-sans font-semibold text-sm text-kalvium-text dark:text-kalvium-dark-text truncate">
                            {part.eventTitle}
                          </h4>
                          <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                            {part.eventDate}
                            {part.eventVenue ? ` · ${part.eventVenue}` : ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCertEvent({
                            id: part.eventId,
                            title: part.eventTitle,
                            date: part.eventDate,
                            venue: part.eventVenue,
                          });
                          setCertModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold text-kalvium-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/50 transition shrink-0"
                      >
                        Edit
                      </button>
                    </div>

                    {part.isTeamEvent && part.teamName && (
                      <div className="p-3 rounded-xl bg-kalvium-surface-alt/60 dark:bg-kalvium-dark-surface-alt/60 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                            Team {part.teamName}
                          </span>
                          {part.projectTitle && (
                            <span className="text-kalvium-muted dark:text-kalvium-dark-muted">{part.projectTitle}</span>
                          )}
                        </div>
                        {part.teammates && part.teammates.length > 0 && (
                          <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">
                            {part.teammates
                              .map((m: any) => (m.role ? `${m.name} (${m.role})` : m.name))
                              .join(", ")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-kalvium-border dark:border-kalvium-dark-border text-xs">
                    <span className="text-kalvium-success font-medium inline-flex items-center gap-1.5">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>
                        {part.certificateType === "PARTICIPATION"
                          ? "Participation certificate"
                          : part.certificateType}
                      </span>
                    </span>

                    {part.certificateUrl && (
                      <a
                        href={part.certificateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-kalvium-coral hover:underline"
                      >
                        <span>Open</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 4: REQUESTS                                                  */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "REQUESTS" && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-lg font-bold text-kalvium-text dark:text-kalvium-dark-text">
                My event requests
              </h2>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                Track review progress and feedback from campus staff.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchRequests}
              disabled={requestsLoading}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-coral text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text transition disabled:opacity-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${requestsLoading ? "animate-spin text-kalvium-coral" : ""}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">In review</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-warning">
                {requestStats.pending}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Approved</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-success">
                {requestStats.approved}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Needs changes</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-coral">
                {requestStats.declined}
              </p>
            </div>
          </div>

          {requestsLoading ? (
            <ListSkeleton count={3} />
          ) : requestedEvents.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-center">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                No event proposals yet
              </h3>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted max-w-sm mx-auto mt-1.5 mb-5 leading-relaxed">
                Submit a workshop, study meetup, or club gathering. Campus staff will verify details before publishing.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleTabChange("CREATE_AI")}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98]"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Upload a poster</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange("CREATE_MANUAL")}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral text-kalvium-text dark:text-kalvium-dark-text text-sm font-semibold transition"
                >
                  <PenTool className="w-4 h-4" aria-hidden="true" />
                  <span>Enter details</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
              {requestedEvents.map((ev: any) => (
                <div key={ev.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <ProposalThumbnail posterUrl={ev.posterUrl} title={ev.title} />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-semibold text-kalvium-muted dark:text-kalvium-dark-muted">
                            {ev.category}
                          </span>
                          {renderStatusBadge(ev.status)}
                          {ev.status === "APPROVED" && <CampusVerifiedBadge size="sm" />}
                          {ev.isModified && (
                            <span className="text-[11px] font-medium text-kalvium-warning bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint px-2 py-0.5 rounded-md">
                              Updated
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                          {ev.endDate && ev.endDate !== ev.date ? `${ev.date} to ${ev.endDate}` : ev.date}
                          {" · "}
                          {ev.startTime} – {ev.endTime}
                          {" · "}
                          {ev.venue}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setEditModalEvent(ev)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral hover:text-kalvium-coral transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{ev.status === "APPROVED" ? "Request edit" : "Edit"}</span>
                      </button>

                      {ev.status === "APPROVED" && (
                        <Link
                          href={`/events/${ev.id}`}
                          className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral hover:text-kalvium-coral transition"
                        >
                          <span>View page</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      )}

                      {confirmDeleteId === ev.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteRequest(ev.id)}
                            className="min-h-[34px] px-3 rounded-full text-xs font-semibold bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition"
                          >
                            Withdraw
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] px-3 rounded-full text-xs font-medium text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border hover:text-kalvium-text transition"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeleteRequest(ev.id)}
                          aria-label={`Withdraw ${ev.title}`}
                          title="Withdraw request"
                          className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] p-2 rounded-full text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/40 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {ev.modificationRequested && (
                    <div className="p-3.5 rounded-xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border text-xs space-y-1">
                      <p className="font-semibold text-kalvium-warning inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit request awaiting staff review</span>
                      </p>
                      <p className="text-kalvium-muted dark:text-kalvium-dark-muted">
                        {ev.modificationReason || "Details update requested."}
                      </p>
                      {ev.changesSummary && ev.changesSummary.length > 0 && (
                        <p className="text-kalvium-muted dark:text-kalvium-dark-muted">
                          Fields: {ev.changesSummary.map((c: any) => c.label || c.field).join(", ")}
                        </p>
                      )}
                    </div>
                  )}

                  {ev.status === "DECLINED" && (
                    <div className="p-3.5 rounded-xl bg-kalvium-coral-tint/60 dark:bg-kalvium-dark-coral-tint border border-kalvium-coral/20 text-xs space-y-1">
                      <p className="font-semibold text-kalvium-coral inline-flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Needs changes before publishing</span>
                      </p>
                      <p className="text-kalvium-text dark:text-kalvium-dark-text">
                        {ev.declineReason || "This proposal could not be verified."}
                      </p>
                      {ev.declineCustomNotes && (
                        <p className="text-kalvium-muted dark:text-kalvium-dark-muted pt-1">
                          Staff note: {ev.declineCustomNotes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 5: PROPOSE AN EVENT (Poster Upload or Manual Details)        */}
      {/* ---------------------------------------------------------------- */}
      {isCreateTab && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs sm:text-sm text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                New event proposals are reviewed by campus staff for venue availability and accuracy before going live.
              </p>
            </div>

            {/* Clean Inline Mode Switcher */}
            <div className="inline-flex p-1 rounded-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => handleTabChange("CREATE_AI")}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  activeTab === "CREATE_AI"
                    ? "bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text shadow-xs"
                    : "text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-kalvium-coral" aria-hidden="true" />
                <span>From a poster</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("CREATE_MANUAL")}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  activeTab === "CREATE_MANUAL"
                    ? "bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text shadow-xs"
                    : "text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
                }`}
              >
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manual details</span>
              </button>
            </div>
          </div>

          {activeTab === "CREATE_AI" ? (
            <CreateEventStudio
              onComplete={() => {
                handleTabChange("REQUESTS");
                fetchRequests();
              }}
            />
          ) : (
            <ManualEventForm
              onComplete={() => {
                handleTabChange("REQUESTS");
                fetchRequests();
              }}
            />
          )}
        </div>
      )}

      {/* Certificate & Achievement Upload Modal */}
      {selectedCertEvent && (
        <UploadCertificateModal
          isOpen={certModalOpen}
          onClose={() => {
            setCertModalOpen(false);
            setSelectedCertEvent(null);
          }}
          eventId={selectedCertEvent.id}
          eventTitle={selectedCertEvent.title}
          eventDate={selectedCertEvent.date}
          eventVenue={selectedCertEvent.venue}
          onSuccess={() => {
            fetchEnrolledEvents();
            fetchStudentParticipations();
          }}
        />
      )}

      {/* Edit Proposal / Request Modification Modal */}
      {editModalEvent && (
        <EditEventModal
          isOpen={Boolean(editModalEvent)}
          onClose={() => setEditModalEvent(null)}
          event={editModalEvent}
          userRole={user.role}
          onSuccess={() => {
            setEditModalEvent(null);
            fetchRequests();
          }}
        />
      )}
    </div>
  );
}

function ProposalThumbnail({ posterUrl, title }: { posterUrl?: string | null; title: string }) {
  const [failed, setFailed] = useState(false);

  if (!posterUrl || failed) {
    return (
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-center text-kalvium-muted shrink-0">
        <ImageIcon className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={posterUrl}
      alt={title}
      onError={() => setFailed(true)}
      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt shrink-0 border border-kalvium-border dark:border-kalvium-dark-border"
    />
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="h-8 w-56 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
          <div className="h-24 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        </div>
      }
    >
      <StudentDashboardContent />
    </Suspense>
  );
}

function renderStatusBadge(status: string) {
  switch (status) {
    case "APPROVED":
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success px-2 py-0.5 rounded-md">
          <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Approved</span>
        </span>
      );
    case "PENDING":
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning px-2 py-0.5 rounded-md">
          <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>In review</span>
        </span>
      );
    case "DECLINED":
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral px-2 py-0.5 rounded-md">
          <XCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Declined</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center text-[11px] font-medium bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted dark:text-kalvium-dark-muted px-2 py-0.5 rounded-md">
          Draft
        </span>
      );
  }
}
