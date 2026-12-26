"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  RefreshCw,
  PenTool,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Edit3,
  ArrowRight,
  Image as ImageIcon,
} from "lucide-react";
import CampusVerifiedBadge from "@/components/CampusVerifiedBadge";
import CreateEventStudio from "@/components/CreateEventStudio";
import ManualEventForm from "@/components/ManualEventForm";
import RequestDeleteModal from "@/components/RequestDeleteModal";
import EditEventModal from "@/components/EditEventModal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { getTimeGreeting } from "@/lib/time";

function SubmissionThumbnail({ posterUrl, title }: { posterUrl?: string | null; title: string }) {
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

function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-16 h-16 rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse shrink-0" />
            <div className="space-y-2.5 flex-1">
              <div className="h-3.5 w-24 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
              <div className="h-4 w-2/3 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
              <div className="h-3 w-1/3 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
            </div>
          </div>
          <div className="h-9 w-24 rounded-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse shrink-0" />
        </div>
      ))}
    </div>
  );
}

function OrganizerDashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"SUBMISSIONS" | "CREATE_AI" | "CREATE_MANUAL">("SUBMISSIONS");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteRequestEvent, setDeleteRequestEvent] = useState<{
    id: string;
    title: string;
    date?: string;
    venue?: string;
  } | null>(null);

  const [editModalEvent, setEditModalEvent] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const { success, error } = useToast();

  const handleTabChange = (newTab: "SUBMISSIONS" | "CREATE_AI" | "CREATE_MANUAL") => {
    setActiveTab(newTab);
    if (newTab === "SUBMISSIONS") {
      router.replace("/dashboard/organizer", { scroll: false });
    } else if (newTab === "CREATE_AI") {
      router.replace("/dashboard/organizer?tab=create", { scroll: false });
    } else if (newTab === "CREATE_MANUAL") {
      router.replace("/dashboard/organizer?tab=create_manual", { scroll: false });
    }
  };

  useEffect(() => {
    const tabParam = searchParams.get("tab")?.toLowerCase();
    if (tabParam === "create" || tabParam === "create_ai") {
      setActiveTab("CREATE_AI");
    } else if (tabParam === "create_manual") {
      setActiveTab("CREATE_MANUAL");
    } else {
      setActiveTab("SUBMISSIONS");
    }
  }, [searchParams]);

  const fetchOrganizerData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/organizer/events", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (confirmDeleteId !== eventId) {
      setConfirmDeleteId(eventId);
      return;
    }
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/organizer/events/${eventId}`, { method: "DELETE" });
      if (res.ok) {
        success("Event deleted.");
        fetchOrganizerData();
      } else {
        const errorData = await res.json();
        error(errorData.error || "Could not delete this event.");
      }
    } catch {
      error("Network error while deleting the event.");
    }
  };

  const handleCancelDeletionRequest = async (eventId: string) => {
    try {
      const res = await fetch(`/api/organizer/events/${eventId}/request-delete`, { method: "DELETE" });
      if (res.ok) {
        success("Deletion request withdrawn.");
        fetchOrganizerData();
      } else {
        const errorData = await res.json();
        error(errorData.error || "Could not withdraw the deletion request.");
      }
    } catch {
      error("Network error while withdrawing the request.");
    }
  };

  const handleCancelModificationRequest = async (eventId: string) => {
    try {
      const res = await fetch(`/api/events/${eventId}/modify`, { method: "DELETE" });
      if (res.ok) {
        success("Modification request withdrawn.");
        fetchOrganizerData();
      } else {
        const errorData = await res.json();
        error(errorData.error || "Could not withdraw the modification request.");
      }
    } catch {
      error("Network error while cancelling the modification request.");
    }
  };

  const handleOpenEdit = (ev: any) => {
    setEditModalEvent(ev);
    setEditModalOpen(true);
  };

  useEffect(() => {
    if (user) {
      fetchOrganizerData();
    }
  }, [user]);

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-8 w-64 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <div className="h-24 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <ListSkeleton count={3} />
      </div>
    );
  }

  const events = data?.events || [];
  const stats = data?.stats || { pending: 0, approved: 0, declined: 0, total: 0 };
  const isCreateTab = activeTab === "CREATE_AI" || activeTab === "CREATE_MANUAL";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-kalvium-text dark:text-kalvium-dark-text">
            {getTimeGreeting()}, {user?.name?.split(" ")[0] || "Organizer"}
          </h1>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1">
            Submit campus events, track review status, and request updates.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {user?.role === "CAMPUS_MANAGER" && (
            <Link
              href="/dashboard/manager"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-success text-kalvium-success text-sm font-semibold transition"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Verification queue</span>
            </Link>
          )}
          {!isCreateTab && (
            <button
              type="button"
              onClick={() => handleTabChange("CREATE_AI")}
              className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Submit an event</span>
            </button>
          )}
        </div>
      </header>

      {/* Clean Underline Tabs */}
      <nav
        aria-label="Organizer portal sections"
        className="flex items-center gap-6 border-b border-kalvium-border dark:border-kalvium-dark-border mb-8 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => handleTabChange("SUBMISSIONS")}
          aria-current={activeTab === "SUBMISSIONS" ? "page" : undefined}
          className={`relative pb-3.5 text-sm whitespace-nowrap transition-colors flex items-center gap-2 shrink-0 ${
            activeTab === "SUBMISSIONS"
              ? "font-semibold text-kalvium-text dark:text-kalvium-dark-text"
              : "font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
          }`}
        >
          <span>Submissions</span>
          {events.length > 0 && (
            <span
              className={`tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                activeTab === "SUBMISSIONS"
                  ? "bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral"
                  : "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted"
              }`}
            >
              {events.length}
            </span>
          )}
          {activeTab === "SUBMISSIONS" && (
            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-kalvium-coral" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("CREATE_AI")}
          aria-current={isCreateTab ? "page" : undefined}
          className={`relative pb-3.5 text-sm whitespace-nowrap transition-colors shrink-0 ${
            isCreateTab
              ? "font-semibold text-kalvium-text dark:text-kalvium-dark-text"
              : "font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
          }`}
        >
          <span>Submit event</span>
          {isCreateTab && (
            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-kalvium-coral" />
          )}
        </button>
      </nav>

      {/* Create Event Tab (Inline Mode Switcher) */}
      {isCreateTab ? (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
              Upload a poster to pre-fill details automatically, or enter everything manually.
            </p>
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
                handleTabChange("SUBMISSIONS");
                fetchOrganizerData();
              }}
            />
          ) : (
            <ManualEventForm
              onComplete={() => {
                handleTabChange("SUBMISSIONS");
                fetchOrganizerData();
              }}
            />
          )}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Unified Hairline-Divided Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">In review</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-warning">
                {stats.pending}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Approved &amp; live</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-success">
                {stats.approved}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">Needs changes</p>
              <p className="mt-1.5 font-sans text-2xl sm:text-3xl font-bold tabular-nums text-kalvium-coral">
                {stats.declined}
              </p>
            </div>
          </div>

          {/* List Header */}
          <div className="flex items-center justify-between pt-2">
            <h2 className="font-sans text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text">
              Submission history
            </h2>
            <button
              type="button"
              onClick={fetchOrganizerData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-coral text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-kalvium-coral" : ""}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <ListSkeleton count={3} />
          ) : events.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                No submissions yet
              </h3>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted max-w-sm mx-auto mt-1.5 mb-5">
                Share your first club poster or fill in the event details to send it for staff review.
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
              {events.map((ev: any) => (
                <div key={ev.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <SubmissionThumbnail posterUrl={ev.posterUrl} title={ev.title} />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-semibold text-kalvium-muted dark:text-kalvium-dark-muted">
                            {ev.category}
                          </span>
                          {renderStatusBadge(ev.status)}
                          {ev.isModified && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning px-2 py-0.5 rounded-md">
                              <RefreshCw size={11} aria-hidden="true" />
                              <span>Updated</span>
                            </span>
                          )}
                          {ev.modificationRequested && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning px-2 py-0.5 rounded-md">
                              <Clock size={11} aria-hidden="true" />
                              <span>Edit in review</span>
                            </span>
                          )}
                          {ev.status === "APPROVED" && <CampusVerifiedBadge size="sm" />}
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
                        onClick={() => handleOpenEdit(ev)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{ev.status === "APPROVED" ? "Request edit" : "Edit draft"}</span>
                      </button>

                      {ev.status === "APPROVED" && (
                        <Link
                          href={`/events/${ev.id}`}
                          className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition"
                        >
                          <span>View page</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      )}

                      {ev.deletionRequested ? (
                        <button
                          type="button"
                          onClick={() => handleCancelDeletionRequest(ev.id)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border transition"
                        >
                          Withdraw request
                        </button>
                      ) : ev.status === "APPROVED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteRequestEvent({
                              id: ev.id,
                              title: ev.title,
                              date: ev.date,
                              venue: ev.venue,
                            })
                          }
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/40 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Request removal</span>
                        </button>
                      ) : confirmDeleteId === ev.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev.id)}
                            className="min-h-[34px] px-3 rounded-full text-xs font-semibold bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] px-3 rounded-full text-xs font-medium text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border transition"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev.id)}
                          aria-label={`Delete ${ev.title}`}
                          title="Delete draft"
                          className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] p-2 rounded-full text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/40 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {ev.modificationRequested && (
                    <div className="p-4 rounded-xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-kalvium-warning">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit request awaiting staff approval</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCancelModificationRequest(ev.id)}
                          className="px-3 py-1 rounded-full text-[11px] font-semibold text-kalvium-muted hover:text-kalvium-coral bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border transition"
                        >
                          Withdraw
                        </button>
                      </div>
                      <p className="text-kalvium-text dark:text-kalvium-dark-text">
                        {ev.modificationReason || "Updated event details submitted."}
                      </p>
                      {Array.isArray(ev.changesSummary) && ev.changesSummary.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {ev.changesSummary.map((c: any, i: number) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-md bg-white/80 dark:bg-kalvium-dark-surface/80 text-[11px] border border-kalvium-border dark:border-kalvium-dark-border"
                            >
                              <strong className="font-semibold">{c.label}:</strong>{" "}
                              <span className="line-through text-kalvium-muted">{c.oldValue}</span>{" "}
                              <span className="text-kalvium-success font-semibold">{c.newValue}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {ev.deletionRequested && (
                    <div className="p-3.5 rounded-xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border text-xs space-y-1">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-kalvium-warning">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Removal request awaiting staff review</span>
                      </p>
                      <p className="text-kalvium-text dark:text-kalvium-dark-text">{ev.deletionReason}</p>
                      {ev.deletionNotes && (
                        <p className="text-kalvium-muted dark:text-kalvium-dark-muted">{ev.deletionNotes}</p>
                      )}
                    </div>
                  )}

                  {ev.status === "DECLINED" && (
                    <div className="p-3.5 rounded-xl bg-kalvium-coral-tint/60 dark:bg-kalvium-dark-coral-tint border border-kalvium-coral/20 text-xs space-y-1">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-kalvium-coral">
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Needs changes before publishing</span>
                      </p>
                      <p className="text-kalvium-text dark:text-kalvium-dark-text">
                        {ev.declineReason || "This submission could not be verified."}
                      </p>
                      {ev.declineCustomNotes && (
                        <p className="text-kalvium-muted dark:text-kalvium-dark-muted pt-0.5">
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

      {editModalEvent && (
        <EditEventModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setEditModalEvent(null);
          }}
          event={editModalEvent}
          userRole={user?.role}
          onSuccess={fetchOrganizerData}
        />
      )}

      {deleteRequestEvent && (
        <RequestDeleteModal
          isOpen={Boolean(deleteRequestEvent)}
          onClose={() => setDeleteRequestEvent(null)}
          eventId={deleteRequestEvent.id}
          eventTitle={deleteRequestEvent.title}
          eventDate={deleteRequestEvent.date}
          eventVenue={deleteRequestEvent.venue}
          onSuccess={fetchOrganizerData}
        />
      )}
    </div>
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

export default function OrganizerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="h-8 w-64 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
          <div className="h-24 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        </div>
      }
    >
      <OrganizerDashboardContent />
    </Suspense>
  );
}
