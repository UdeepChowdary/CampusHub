"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  MapPin,
  Calendar,
  Sparkles,
  Plus,
  ArrowRight,
  Edit3,
  RefreshCw,
  ExternalLink,
  Search,
  Eye,
  Users,
  Trash2,
  Award,
  Trophy,
  FileText,
  Image as ImageIcon,
  X,
  Info,
  History,
  GraduationCap,
  Building2,
  PenTool,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useAuth } from "@/context/AuthContext";
import { auth as firebaseClientAuth } from "@/lib/firebase/client";
import { ConfidenceLevel } from "@/lib/poster-shared";
import { getTimeGreeting } from "@/lib/time";

const DeclineReasonModal = dynamic(() => import("@/components/DeclineReasonModal"), { ssr: false });
const EventAttendeesModal = dynamic(() => import("@/components/EventAttendeesModal"), { ssr: false });
const EditEventModal = dynamic(() => import("@/components/EditEventModal"), { ssr: false });

type ManagerTab = "PENDING" | "MODIFICATIONS" | "APPROVED" | "DECLINED" | "ACHIEVEMENTS";

function PosterThumb({
  posterUrl,
  title,
  size = "md",
  muted = false,
}: {
  posterUrl?: string | null;
  title: string;
  size?: "sm" | "md";
  muted?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const dims = size === "sm" ? "w-14 h-14" : "w-16 h-16";

  if (!posterUrl || failed) {
    return (
      <div
        className={`${dims} rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-center text-kalvium-muted shrink-0`}
      >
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
      className={`${dims} rounded-xl object-cover bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt shrink-0 border border-kalvium-border dark:border-kalvium-dark-border ${
        muted ? "opacity-70" : ""
      }`}
    />
  );
}

function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-5 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse shrink-0" />
          <div className="space-y-2.5 flex-1">
            <div className="h-3.5 w-24 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
            <div className="h-4 w-1/2 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
            <div className="h-3 w-1/3 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function getAuthHeaders(withJson = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = withJson ? { "Content-Type": "application/json" } : {};
  try {
    const idToken = await firebaseClientAuth.currentUser?.getIdToken();
    if (idToken) headers["Authorization"] = `Bearer ${idToken}`;
  } catch {
    // Continue with session cookie
  }
  return headers;
}

export default function CampusManagerVerificationQueue() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editableFields, setEditableFields] = useState<any>({});

  const [attendeesEvent, setAttendeesEvent] = useState<{
    id: string;
    title: string;
    date?: string;
    venue?: string;
  } | null>(null);
  const [editModalEvent, setEditModalEvent] = useState<any | null>(null);

  const [modReviewingId, setModReviewingId] = useState<string | null>(null);
  const [modReviewNotes, setModReviewNotes] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ManagerTab>("PENDING");
  const [history, setHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [achievements, setAchievements] = useState<any[]>([]);
  const [achievementStats, setAchievementStats] = useState({
    totalSubmissions: 0,
    totalAwards: 0,
    totalTeams: 0,
    uniqueStudents: 0,
    uniqueEvents: 0,
  });
  const [achievementsLoading, setAchievementsLoading] = useState(false);
  const [achievementSearch, setAchievementSearch] = useState("");
  const [achievementFilter, setAchievementFilter] = useState<"ALL" | "AWARDS" | "TEAMS" | "PARTICIPATION">("ALL");
  const [previewMedia, setPreviewMedia] = useState<{ url: string; title: string; isPdf: boolean } | null>(null);

  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showNotice = (type: "success" | "error", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const handleManagerDeleteEvent = async (eventId: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/organizer/events/${eventId}`, { method: "DELETE", headers });
      if (res.ok) {
        showNotice("success", "Event permanently deleted.");
        fetchHistory();
        fetchPendingQueue();
        if (selectedEvent?.id === eventId) setSelectedEvent(null);
      } else {
        const err = await res.json();
        showNotice("error", err.error || "Could not delete this event.");
      }
    } catch {
      showNotice("error", "Network error while deleting the event.");
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const handleDismissDeletionRequest = async (eventId: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/organizer/events/${eventId}/request-delete`, { method: "DELETE", headers });
      if (res.ok) {
        showNotice("success", "Removal request dismissed. Event remains live.");
        fetchPendingQueue();
      } else {
        showNotice("error", "Could not dismiss the removal request.");
      }
    } catch {
      showNotice("error", "Network error while dismissing the request.");
    }
  };

  const handleReviewModification = async (eventId: string, action: "APPROVE" | "REJECT") => {
    setModReviewingId(eventId);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/manager/modifications", {
        method: "POST",
        headers,
        body: JSON.stringify({
          eventId,
          action,
          reviewNotes: modReviewNotes[eventId] || "",
        }),
      });

      if (res.ok) {
        if (action === "APPROVE") {
          confetti({
            particleCount: 65,
            spread: 58,
            origin: { y: 0.6 },
            colors: ["#D44A32", "#B8823C", "#387050"],
          });
          showNotice("success", "Updates approved and published to students.");
        } else {
          showNotice("success", "Edit request declined. Live details are unchanged.");
        }
        fetchPendingQueue();
        fetchHistory();
      } else {
        const err = await res.json();
        showNotice("error", err.error || "Could not process this edit request.");
      }
    } catch {
      showNotice("error", "Network error while reviewing the edit request.");
    } finally {
      setModReviewingId(null);
    }
  };

  const fetchPendingQueue = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/manager/pending", { headers, cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.pendingEvents && json.pendingEvents.length > 0 && !selectedEvent) {
          selectEventForReview(json.pendingEvents[0]);
        }
      }
    } catch (e) {
      console.error("Queue load error:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/manager/history", { headers, cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setHistory(json.history || []);
      }
    } catch (e) {
      console.error("History load error:", e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchAchievements = async () => {
    if (!user) return;
    setAchievementsLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/manager/achievements", { headers, cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setAchievements(json.achievements || []);
        if (json.stats) setAchievementStats(json.stats);
      }
    } catch (e) {
      console.error("Achievements load error:", e);
    } finally {
      setAchievementsLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingQueue();
    fetchHistory();
    fetchAchievements();
  }, [user]);

  const selectEventForReview = (event: any) => {
    setSelectedEvent(event);
    setEditableFields({
      title: event.title,
      date: event.date,
      endDate: event.endDate || event.date || "",
      isMultiDay: Boolean(event.isMultiDay || (event.endDate && event.endDate !== event.date)),
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      organizerName: event.organizerName || "",
      category: event.category,
      summary: event.summary,
      description: event.description,
    });
    setIsEditing(false);
  };

  const handleApprove = async () => {
    if (!selectedEvent) return;
    setActionLoading(true);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/manager/verify", {
        method: "POST",
        headers,
        body: JSON.stringify({
          eventId: selectedEvent.id,
          action: "APPROVE",
          corrections: isEditing ? editableFields : undefined,
        }),
      });

      if (res.ok) {
        confetti({
          particleCount: 75,
          spread: 65,
          origin: { y: 0.6 },
          colors: ["#D44A32", "#B8823C", "#387050"],
        });
        showNotice("success", `"${selectedEvent.title}" is now verified and published.`);
        setSelectedEvent(null);
        fetchPendingQueue();
        fetchHistory();
      } else {
        showNotice("error", "Could not approve this event.");
      }
    } catch {
      showNotice("error", "Network error while approving this event.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDecline = async (reason: string, customNotes: string) => {
    if (!selectedEvent) return;
    setActionLoading(true);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/manager/verify", {
        method: "POST",
        headers,
        body: JSON.stringify({
          eventId: selectedEvent.id,
          action: "DECLINE",
          reason,
          customNotes,
        }),
      });

      if (res.ok) {
        showNotice("success", "Event declined and feedback saved for the organizer.");
        setSelectedEvent(null);
        fetchPendingQueue();
        fetchHistory();
      } else {
        showNotice("error", "Could not decline this event.");
      }
    } catch {
      showNotice("error", "Network error while declining this event.");
    } finally {
      setActionLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-8 w-64 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <ListSkeleton count={3} />
      </div>
    );
  }

  if (!user || user.role?.toUpperCase() !== "CAMPUS_MANAGER") {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
          <div className="w-12 h-12 rounded-2xl bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text mb-2">
            Campus manager portal
          </h2>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mb-6 leading-relaxed">
            Sign in with a campus manager account to review and publish events.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center min-h-[42px] px-6 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const stats = data?.stats || { pending: 0, approved: 0, declined: 0, total: 0, modificationRequests: 0 };
  const pendingEvents = data?.pendingEvents || [];
  const modRequests = data?.modificationRequests || [];
  const modCount = modRequests.length || stats.modificationRequests || 0;
  const approvedHistory = history.filter((h) => h.action === "APPROVED");
  const declinedHistory = history.filter((h) => h.action === "DECLINED");

  const filteredAchievements = achievements.filter((item) => {
    if (achievementSearch.trim()) {
      const q = achievementSearch.toLowerCase();
      const hit =
        (item.userName || "").toLowerCase().includes(q) ||
        (item.userEmail || "").toLowerCase().includes(q) ||
        (item.eventTitle || "").toLowerCase().includes(q) ||
        (item.awardTitle || "").toLowerCase().includes(q) ||
        (item.teamName || "").toLowerCase().includes(q) ||
        (item.notes || "").toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (achievementFilter === "AWARDS") return Boolean(item.hasWonPrize);
    if (achievementFilter === "TEAMS") return Boolean(item.isTeamEvent);
    if (achievementFilter === "PARTICIPATION") return item.certificateType === "PARTICIPATION" || !item.hasWonPrize;
    return true;
  });

  let confidenceMap: Record<string, ConfidenceLevel> = {
    title: "HIGH",
    date: "HIGH",
    startTime: "MEDIUM",
    endTime: "LOW",
    venue: "HIGH",
    organizerName: "LOW",
  };
  if (selectedEvent?.analyses && selectedEvent.analyses[0]?.confidenceData) {
    try {
      confidenceMap = {
        ...confidenceMap,
        ...JSON.parse(selectedEvent.analyses[0].confidenceData),
      };
    } catch {
      // fallback
    }
  }

  const tabs: Array<{ key: ManagerTab; label: string; count?: number; attention?: boolean }> = [
    { key: "PENDING", label: "Pending", count: stats.pending },
    { key: "MODIFICATIONS", label: "Edit requests", count: modCount, attention: modCount > 0 },
    { key: "APPROVED", label: "Approved", count: stats.approved },
    { key: "DECLINED", label: "Declined", count: stats.declined },
    { key: "ACHIEVEMENTS", label: "Achievements", count: achievementStats.totalSubmissions },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-kalvium-text dark:text-kalvium-dark-text">
            {getTimeGreeting()}, {user.name?.split(" ")[0] || "Manager"}
          </h1>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1">
            Review event submissions, approve updates, and verify campus listings.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/dashboard/manager/history"
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-coral text-kalvium-text dark:text-kalvium-dark-text text-sm font-medium transition"
          >
            <History className="w-4 h-4" aria-hidden="true" />
            <span>History</span>
          </Link>
          <Link
            href="/events/create?mode=manual"
            className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add event</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              fetchPendingQueue();
              fetchHistory();
              fetchAchievements();
            }}
            aria-label="Refresh queue"
            title="Refresh"
            className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] p-2.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-muted hover:text-kalvium-text hover:border-kalvium-coral transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-kalvium-coral" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Inline Status Notice */}
      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-6 px-4 py-3.5 rounded-2xl border text-sm font-medium flex items-center justify-between gap-3 ${
            notice.type === "error"
              ? "bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint border-kalvium-coral/30 text-kalvium-coral"
              : "bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint border-kalvium-success-border dark:border-kalvium-dark-border text-kalvium-success"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="p-1 rounded-full hover:opacity-75 transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Quick Banner for Pending Edit Requests */}
      {modCount > 0 && activeTab !== "MODIFICATIONS" && (
        <div className="mb-6 p-4 rounded-2xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border border-l-4 border-l-kalvium-warning flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-kalvium-warning shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-kalvium-text dark:text-kalvium-dark-text">
              <strong>{modCount}</strong> edit {modCount === 1 ? "request is" : "requests are"} waiting for review before live event details update.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("MODIFICATIONS")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-kalvium-warning hover:underline whitespace-nowrap self-start sm:self-auto"
          >
            <span>Review now</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Removal Requests Band */}
      {data?.deletionRequests && data.deletionRequests.length > 0 && (
        <div className="mb-8 p-5 rounded-2xl bg-kalvium-warning-tint/60 dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-kalvium-warning" aria-hidden="true" />
              <span>Removal requests ({data.deletionRequests.length})</span>
            </h2>
            <span className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
              Decide whether to remove or keep these live events.
            </span>
          </div>

          <div className="divide-y divide-kalvium-warning-border/60 dark:divide-kalvium-dark-border rounded-xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border overflow-hidden">
            {data.deletionRequests.map((reqEvent: any) => (
              <div
                key={reqEvent.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <Link href={`/events/${reqEvent.id}`} target="_blank">
                    <h3 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:text-kalvium-coral truncate">
                      {reqEvent.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                    {reqEvent.category} · {reqEvent.date} · {reqEvent.venue}
                  </p>
                  <p className="text-xs text-kalvium-text dark:text-kalvium-dark-text">
                    Reason: {reqEvent.deletionReason || "Not provided"}
                    {reqEvent.deletionNotes ? ` — ${reqEvent.deletionNotes}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDismissDeletionRequest(reqEvent.id)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border text-xs font-medium text-kalvium-muted hover:text-kalvium-text transition"
                  >
                    Keep event
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManagerDeleteEvent(reqEvent.id)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-xs font-semibold transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Underline Tabs */}
      <nav
        aria-label="Manager portal sections"
        className="flex items-center gap-6 border-b border-kalvium-border dark:border-kalvium-dark-border mb-8 overflow-x-auto no-scrollbar"
      >
        {tabs.map((t) => {
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setActiveTab(t.key);
                if (t.key === "APPROVED" || t.key === "DECLINED") fetchHistory();
                if (t.key === "ACHIEVEMENTS") fetchAchievements();
              }}
              aria-current={isActive ? "page" : undefined}
              className={`relative pb-3.5 text-sm whitespace-nowrap transition-colors flex items-center gap-2 shrink-0 ${
                isActive
                  ? "font-semibold text-kalvium-text dark:text-kalvium-dark-text"
                  : "font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
              }`}
            >
              <span>{t.label}</span>
              {typeof t.count === "number" && t.count > 0 && (
                <span
                  className={`tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                    t.attention
                      ? "bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning"
                      : isActive
                      ? "bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral"
                      : "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted"
                  }`}
                >
                  {t.count}
                </span>
              )}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-kalvium-coral" />
              )}
            </button>
          );
        })}
      </nav>

      {/* ---------------------------------------------------------------- */}
      {/* TAB 1: PENDING QUEUE + SIDE-BY-SIDE REVIEW STUDIO                */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "PENDING" && (
        loading ? (
          <ListSkeleton count={3} />
        ) : pendingEvents.length === 0 ? (
          <div className="space-y-8 animate-fade-in">
            <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl max-w-lg mx-auto">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                Queue is clear
              </h2>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1.5 mb-5 max-w-sm mx-auto leading-relaxed">
                All submitted events have been reviewed. New submissions will appear here right away.
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <Link
                  href="/events"
                  className="inline-flex items-center min-h-[42px] px-5 py-2 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition"
                >
                  View public feed
                </Link>
                {modCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("MODIFICATIONS")}
                    className="inline-flex items-center min-h-[42px] px-5 py-2 rounded-full border border-kalvium-warning text-kalvium-warning text-sm font-semibold transition"
                  >
                    Review edits ({modCount})
                  </button>
                )}
              </div>
            </div>

            {approvedHistory.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-sans font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                    Recently approved
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("APPROVED");
                      fetchHistory();
                    }}
                    className="text-xs font-semibold text-kalvium-coral hover:underline"
                  >
                    View all ({approvedHistory.length})
                  </button>
                </div>

                <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
                  {approvedHistory.slice(0, 4).map((entry) => (
                    <HistoryEventRow
                      key={entry.id}
                      entry={entry}
                      confirmDeleteId={confirmDeleteId}
                      onSetConfirmDelete={setConfirmDeleteId}
                      onDelete={handleManagerDeleteEvent}
                      onEdit={setEditModalEvent}
                      onViewAttendees={setAttendeesEvent}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Queue List */}
            <aside className="lg:col-span-4 space-y-2.5">
              <p className="text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted px-1">
                {pendingEvents.length} awaiting review
              </p>

              <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden max-h-[760px] overflow-y-auto">
                {pendingEvents.map((event: any) => {
                  const isSelected = selectedEvent?.id === event.id;
                  const isStudent =
                    event.submitterRole === "STUDENT" || event.organizer?.role === "STUDENT";
                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => selectEventForReview(event)}
                      className={`w-full text-left p-4 flex items-start gap-3 transition-colors ${
                        isSelected
                          ? "bg-kalvium-coral-tint/60 dark:bg-kalvium-dark-coral-tint"
                          : "hover:bg-kalvium-surface-alt/50 dark:hover:bg-kalvium-dark-surface-alt/40"
                      }`}
                    >
                      <PosterThumb posterUrl={event.posterUrl} title={event.title} size="sm" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-semibold text-kalvium-coral">
                            {event.category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">
                            {isStudent ? (
                              <>
                                <GraduationCap className="w-3 h-3" aria-hidden="true" />
                                <span>Student</span>
                              </>
                            ) : (
                              <>
                                <Building2 className="w-3 h-3" aria-hidden="true" />
                                <span>Club</span>
                              </>
                            )}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
                          {event.title}
                        </h3>
                        <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted truncate">
                          {event.endDate && event.endDate !== event.date
                            ? `${event.date} – ${event.endDate}`
                            : event.date}{" "}
                          · {event.startTime}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Side-By-Side Verification Studio */}
            <section className="lg:col-span-8">
              {selectedEvent ? (
                <div className="bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-3xl p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-kalvium-border dark:border-kalvium-dark-border">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning px-2 py-0.5 rounded-md">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>Pending review</span>
                        </span>
                        <span className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">
                          {selectedEvent.submitterRole === "STUDENT" ||
                          selectedEvent.organizer?.role === "STUDENT"
                            ? "Student proposal"
                            : "Club submission"}
                        </span>
                      </div>
                      <h2 className="text-xl font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                        {selectedEvent.title}
                      </h2>
                      <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                        Submitted by{" "}
                        <span className="font-medium text-kalvium-text dark:text-kalvium-dark-text">
                          {selectedEvent.organizerName || selectedEvent.organizer?.name}
                        </span>
                        {selectedEvent.organizer?.email ? ` (${selectedEvent.organizer.email})` : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsEditing(!isEditing)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition shrink-0 ${
                        isEditing
                          ? "bg-kalvium-coral text-white"
                          : "border border-kalvium-border dark:border-kalvium-dark-border text-kalvium-text dark:text-kalvium-dark-text hover:border-kalvium-coral"
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEditing ? "Editing details" : "Edit before approving"}</span>
                    </button>
                  </div>

                  <div className="p-3.5 rounded-xl bg-kalvium-surface-alt/70 dark:bg-kalvium-dark-surface-alt/60 flex items-start gap-2.5 text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                    <Info className="w-4 h-4 text-kalvium-coral shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Double-check the date, time, venue, and organizer against the original poster before publishing.
                    </span>
                  </div>

                  {/* Poster vs Extracted Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    <div className="md:col-span-6 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text inline-flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-kalvium-coral" aria-hidden="true" />
                          <span>Original poster</span>
                        </span>
                        <a
                          href={selectedEvent.originalPosterUrl || selectedEvent.posterUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-kalvium-coral hover:underline inline-flex items-center gap-1"
                        >
                          <span>Full size</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                      <div className="rounded-2xl overflow-hidden bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedEvent.originalPosterUrl || selectedEvent.posterUrl}
                          alt="Original event poster"
                          className="w-full h-auto object-cover max-h-[460px]"
                        />
                      </div>
                    </div>

                    <div className="md:col-span-6 space-y-3.5">
                      <span className="text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-kalvium-coral" aria-hidden="true" />
                        <span>Extracted details</span>
                      </span>

                      <FieldBlock label="Title" confidence={confidenceMap.title}>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editableFields.title}
                            onChange={(e) => setEditableFields({ ...editableFields, title: e.target.value })}
                            className="w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-3 py-2 text-sm text-kalvium-text dark:text-kalvium-dark-text focus:outline-none"
                          />
                        ) : (
                          <p className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                            {selectedEvent.title}
                          </p>
                        )}
                      </FieldBlock>

                      <FieldBlock
                        label={
                          selectedEvent.isMultiDay || (selectedEvent.endDate && selectedEvent.endDate !== selectedEvent.date)
                            ? "Dates (multi-day)"
                            : "Date"
                        }
                        confidence={confidenceMap.date}
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-medium text-kalvium-text dark:text-kalvium-dark-text cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(editableFields.isMultiDay)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setEditableFields({
                                    ...editableFields,
                                    isMultiDay: checked,
                                    endDate: checked ? editableFields.endDate || editableFields.date : editableFields.date,
                                  });
                                }}
                                className="rounded border-kalvium-border text-kalvium-coral focus:ring-kalvium-coral h-3.5 w-3.5"
                              />
                              <span>Multi-day event</span>
                            </label>
                            {editableFields.isMultiDay ? (
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="date"
                                  value={editableFields.date}
                                  onChange={(e) => setEditableFields({ ...editableFields, date: e.target.value })}
                                  className="w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-2.5 py-1.5 text-xs text-kalvium-text dark:text-kalvium-dark-text focus:outline-none"
                                />
                                <input
                                  type="date"
                                  min={editableFields.date}
                                  value={editableFields.endDate || editableFields.date}
                                  onChange={(e) => setEditableFields({ ...editableFields, endDate: e.target.value })}
                                  className="w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-2.5 py-1.5 text-xs text-kalvium-text dark:text-kalvium-dark-text focus:outline-none"
                                />
                              </div>
                            ) : (
                              <input
                                type="date"
                                value={editableFields.date}
                                onChange={(e) =>
                                  setEditableFields({
                                    ...editableFields,
                                    date: e.target.value,
                                    endDate: e.target.value,
                                  })
                                }
                                className="w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-3 py-2 text-xs text-kalvium-text dark:text-kalvium-dark-text focus:outline-none"
                              />
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-kalvium-text dark:text-kalvium-dark-text">
                            {selectedEvent.endDate && selectedEvent.endDate !== selectedEvent.date
                              ? `${selectedEvent.date} to ${selectedEvent.endDate}`
                              : selectedEvent.date}
                          </p>
                        )}
                      </FieldBlock>

                      <FieldBlock
                        label="Time window"
                        confidence={confidenceMap.startTime || "MEDIUM"}
                        highlight={confidenceMap.startTime === "LOW" || confidenceMap.endTime === "LOW"}
                        hint={
                          confidenceMap.startTime !== "HIGH" || confidenceMap.endTime !== "HIGH"
                            ? "Confirm exact start and end time on the poster."
                            : undefined
                        }
                      >
                        {isEditing ? (
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={editableFields.startTime}
                              onChange={(e) => setEditableFields({ ...editableFields, startTime: e.target.value })}
                              placeholder="10:00 AM"
                              className="bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-2.5 py-1.5 text-xs text-kalvium-text dark:text-kalvium-dark-text"
                            />
                            <input
                              type="text"
                              value={editableFields.endTime}
                              onChange={(e) => setEditableFields({ ...editableFields, endTime: e.target.value })}
                              placeholder="01:00 PM"
                              className="bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-2.5 py-1.5 text-xs text-kalvium-text dark:text-kalvium-dark-text"
                            />
                          </div>
                        ) : (
                          <p className="text-sm font-medium text-kalvium-text dark:text-kalvium-dark-text">
                            {selectedEvent.startTime} – {selectedEvent.endTime}
                          </p>
                        )}
                      </FieldBlock>

                      <FieldBlock label="Venue" confidence={confidenceMap.venue}>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editableFields.venue}
                            onChange={(e) => setEditableFields({ ...editableFields, venue: e.target.value })}
                            className="w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-3 py-2 text-xs text-kalvium-text dark:text-kalvium-dark-text"
                          />
                        ) : (
                          <p className="text-sm text-kalvium-text dark:text-kalvium-dark-text">
                            {selectedEvent.venue}
                          </p>
                        )}
                      </FieldBlock>

                      <FieldBlock
                        label="Organizer / host"
                        confidence={confidenceMap.organizerName || "LOW"}
                        highlight={confidenceMap.organizerName === "LOW"}
                        hint={
                          confidenceMap.organizerName === "LOW"
                            ? "Verify that this host is an approved club or department."
                            : undefined
                        }
                      >
                        {isEditing ? (
                          <input
                            type="text"
                            value={editableFields.organizerName}
                            onChange={(e) =>
                              setEditableFields({ ...editableFields, organizerName: e.target.value })
                            }
                            className="w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-coral/50 rounded-xl px-3 py-2 text-xs text-kalvium-text dark:text-kalvium-dark-text"
                          />
                        ) : (
                          <p className="text-sm text-kalvium-text dark:text-kalvium-dark-text">
                            {selectedEvent.organizerName || selectedEvent.organizer?.name}
                          </p>
                        )}
                      </FieldBlock>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="p-4 rounded-2xl bg-kalvium-surface-alt/60 dark:bg-kalvium-dark-surface-alt/50 space-y-1.5">
                    <span className="text-xs font-semibold text-kalvium-muted dark:text-kalvium-dark-muted">
                      Description
                    </span>
                    {isEditing ? (
                      <textarea
                        rows={3}
                        value={editableFields.description}
                        onChange={(e) => setEditableFields({ ...editableFields, description: e.target.value })}
                        className="w-full bg-white dark:bg-kalvium-dark-surface border border-kalvium-coral/50 rounded-xl p-3 text-sm text-kalvium-text dark:text-kalvium-dark-text focus:outline-none"
                      />
                    ) : (
                      <p className="text-sm text-kalvium-text dark:text-kalvium-dark-text leading-relaxed">
                        {selectedEvent.description}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-kalvium-border dark:border-kalvium-dark-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                      Decisions are logged in verification history.
                    </p>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {confirmDeleteId === selectedEvent.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleManagerDeleteEvent(selectedEvent.id)}
                            className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-3.5 rounded-full text-xs font-medium text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedEvent.id)}
                          disabled={actionLoading}
                          aria-label="Delete submission"
                          title="Delete submission"
                          className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center p-2.5 rounded-full text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/40 transition"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeclineModalOpen(true)}
                        disabled={actionLoading}
                        className="min-h-[42px] px-5 py-2 rounded-full text-sm font-semibold text-kalvium-coral bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint hover:bg-kalvium-coral hover:text-white transition"
                      >
                        Decline
                      </button>

                      <button
                        type="button"
                        onClick={handleApprove}
                        disabled={actionLoading}
                        className="min-h-[42px] px-6 py-2 rounded-full text-sm font-semibold text-white bg-kalvium-success hover:opacity-90 transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{isEditing ? "Save & approve" : "Approve & publish"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl">
                  <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                    Select a submission on the left to review it.
                  </p>
                </div>
              )}
            </section>
          </div>
        )
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 2: EDIT / MODIFICATION REQUESTS                              */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "MODIFICATIONS" && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-lg font-bold text-kalvium-text dark:text-kalvium-dark-text">
                Event edit requests
              </h2>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
                Compare proposed changes against live details before publishing updates.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchPendingQueue}
              disabled={loading}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface hover:border-kalvium-coral text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text transition self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-kalvium-coral" : ""}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <ListSkeleton count={2} />
          ) : modRequests.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl max-w-lg mx-auto">
              <div className="w-11 h-11 rounded-2xl bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                No pending edit requests
              </h3>
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1.5">
                Requested updates to live events will show up here for review.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {modRequests.map((reqEvent: any) => {
                const isReviewing = modReviewingId === reqEvent.id;
                return (
                  <article
                    key={reqEvent.id}
                    className="p-6 rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <PosterThumb posterUrl={reqEvent.posterUrl} title={reqEvent.title} />
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-semibold text-kalvium-coral">{reqEvent.category}</span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning px-2 py-0.5 rounded-md">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              <span>Edit pending</span>
                            </span>
                          </div>
                          <Link href={`/events/${reqEvent.id}`} target="_blank">
                            <h3 className="text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:text-kalvium-coral">
                              {reqEvent.title}
                            </h3>
                          </Link>
                          <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                            {reqEvent.endDate && reqEvent.endDate !== reqEvent.date
                              ? `${reqEvent.date} to ${reqEvent.endDate}`
                              : reqEvent.date}{" "}
                            · {reqEvent.venue}
                          </p>
                          <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                            Requested by {reqEvent.modificationRequestedBy?.name || reqEvent.organizerName || "Organizer"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditModalEvent(reqEvent)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:border-kalvium-coral transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Direct edit</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-kalvium-text dark:text-kalvium-dark-text bg-kalvium-surface-alt/60 dark:bg-kalvium-dark-surface-alt/50 px-4 py-3 rounded-xl">
                      <span className="font-semibold text-kalvium-muted dark:text-kalvium-dark-muted mr-1.5">
                        Reason:
                      </span>
                      {reqEvent.modificationReason || "Details update requested."}
                    </p>

                    {reqEvent.proposedChanges?.posterUrl && reqEvent.proposedChanges.posterUrl !== reqEvent.posterUrl && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <span className="text-xs font-medium text-kalvium-muted">Current poster</span>
                          <div className="rounded-xl overflow-hidden border border-kalvium-border dark:border-kalvium-dark-border bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt h-44">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={reqEvent.posterUrl} alt="Current poster" className="w-full h-full object-contain" />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-xs font-medium text-kalvium-success">Proposed poster</span>
                          <div className="rounded-xl overflow-hidden border border-kalvium-success/50 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt h-44">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={reqEvent.proposedChanges.posterUrl}
                              alt="Proposed poster"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {reqEvent.changesSummary && reqEvent.changesSummary.length > 0 && (
                      <div className="overflow-x-auto rounded-xl border border-kalvium-border dark:border-kalvium-dark-border">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-kalvium-surface-alt/70 dark:bg-kalvium-dark-surface-alt/60 text-kalvium-muted">
                            <tr>
                              <th className="py-2.5 px-4 font-semibold">Field</th>
                              <th className="py-2.5 px-4 font-semibold">Current</th>
                              <th className="py-2.5 px-4 font-semibold">Proposed</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border">
                            {reqEvent.changesSummary.map((diff: any, i: number) => (
                              <tr key={i}>
                                <td className="py-2.5 px-4 font-medium text-kalvium-text dark:text-kalvium-dark-text">
                                  {diff.label || diff.field}
                                </td>
                                <td className="py-2.5 px-4 text-kalvium-muted line-through">
                                  {String(diff.oldValue ?? "—")}
                                </td>
                                <td className="py-2.5 px-4 text-kalvium-success font-semibold">
                                  {String(diff.newValue ?? "—")}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="pt-4 border-t border-kalvium-border dark:border-kalvium-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <input
                        type="text"
                        placeholder="Optional note for the organizer..."
                        value={modReviewNotes[reqEvent.id] || ""}
                        onChange={(e) =>
                          setModReviewNotes({ ...modReviewNotes, [reqEvent.id]: e.target.value })
                        }
                        className="w-full sm:max-w-md px-3.5 py-2.5 rounded-xl text-sm bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border text-kalvium-text dark:text-kalvium-dark-text focus:outline-none focus:border-kalvium-coral"
                      />

                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          disabled={isReviewing}
                          onClick={() => handleReviewModification(reqEvent.id, "REJECT")}
                          className="min-h-[40px] px-4 py-2 rounded-full bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral hover:bg-kalvium-coral hover:text-white text-xs font-semibold transition disabled:opacity-50"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          disabled={isReviewing}
                          onClick={() => handleReviewModification(reqEvent.id, "APPROVE")}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-kalvium-success hover:opacity-90 text-white text-xs font-semibold transition disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>{isReviewing ? "Publishing..." : "Approve updates"}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 3: APPROVED EVENTS                                           */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "APPROVED" && (
        <div className="space-y-4 animate-fade-in">
          <h2 className="font-sans text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text">
            Approved events ({approvedHistory.length})
          </h2>
          {historyLoading ? (
            <ListSkeleton count={3} />
          ) : approvedHistory.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl">
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                No approved events recorded yet.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
              {approvedHistory.map((entry) => (
                <HistoryEventRow
                  key={entry.id}
                  entry={entry}
                  confirmDeleteId={confirmDeleteId}
                  onSetConfirmDelete={setConfirmDeleteId}
                  onDelete={handleManagerDeleteEvent}
                  onEdit={setEditModalEvent}
                  onViewAttendees={setAttendeesEvent}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 4: DECLINED SUBMISSIONS                                      */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "DECLINED" && (
        <div className="space-y-4 animate-fade-in">
          <h2 className="font-sans text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text">
            Declined submissions ({declinedHistory.length})
          </h2>
          {historyLoading ? (
            <ListSkeleton count={3} />
          ) : declinedHistory.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl">
              <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
                No declined submissions.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
              {declinedHistory.map((entry) => (
                <div key={entry.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <PosterThumb posterUrl={entry.event?.posterUrl} title={entry.event?.title || "Event"} muted />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral px-2 py-0.5 rounded-md">
                            <XCircle className="w-3 h-3" aria-hidden="true" />
                            <span>Declined</span>
                          </span>
                          <span className="text-[11px] text-kalvium-muted">{entry.event?.category}</span>
                        </div>
                        <h4 className="text-sm sm:text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
                          {entry.event?.title}
                        </h4>
                        <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                          {entry.event?.date} · {entry.event?.venue}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0 text-xs">
                      <p className="text-kalvium-muted tabular-nums">
                        {new Date(entry.timestamp).toLocaleDateString()}
                      </p>
                      <p className="font-medium text-kalvium-text dark:text-kalvium-dark-text mt-0.5">
                        {entry.manager?.name}
                      </p>
                    </div>
                  </div>
                  {(entry.reason || entry.notes) && (
                    <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted pt-2 border-t border-kalvium-border/70 dark:border-kalvium-dark-border/70">
                      <span className="font-semibold text-kalvium-coral mr-1">Reason:</span>
                      {entry.reason ? `${entry.reason} — ` : ""}
                      {entry.notes || ""}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 5: STUDENT ACHIEVEMENTS                                      */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === "ACHIEVEMENTS" && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted">Submissions</p>
              <p className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-kalvium-text dark:text-kalvium-dark-text">
                {achievementStats.totalSubmissions}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted">Awards</p>
              <p className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-kalvium-warning">
                {achievementStats.totalAwards}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted">Team entries</p>
              <p className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-kalvium-coral">
                {achievementStats.totalTeams}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs font-medium text-kalvium-muted">Students</p>
              <p className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-kalvium-success">
                {achievementStats.uniqueStudents}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-kalvium-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={achievementSearch}
                onChange={(e) => setAchievementSearch(e.target.value)}
                placeholder="Search student, event, or team..."
                className="w-full text-sm pl-10 pr-3 py-2.5 rounded-xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-kalvium-text dark:text-kalvium-dark-text focus:outline-none focus:border-kalvium-coral"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: "ALL", label: `All (${achievements.length})` },
                { id: "AWARDS", label: `Awards (${achievements.filter((a) => a.hasWonPrize).length})` },
                { id: "TEAMS", label: `Teams (${achievements.filter((a) => a.isTeamEvent).length})` },
                { id: "PARTICIPATION", label: "Participation" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setAchievementFilter(filter.id as any)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    achievementFilter === filter.id
                      ? "bg-kalvium-text dark:bg-kalvium-dark-text text-white dark:text-kalvium-dark-bg"
                      : "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted hover:text-kalvium-text"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {achievementsLoading ? (
            <ListSkeleton count={3} />
          ) : filteredAchievements.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl max-w-lg mx-auto">
              <Trophy className="w-8 h-8 text-kalvium-warning mx-auto mb-3" aria-hidden="true" />
              <h3 className="text-base font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text">
                {achievementSearch ? "No matching records" : "No achievements uploaded yet"}
              </h3>
              <p className="text-sm text-kalvium-muted mt-1.5">
                {achievementSearch
                  ? "Try a different student name, event title, or team."
                  : "Student certificates and awards will appear here once uploaded."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredAchievements.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
                          {item.userName}
                        </h4>
                        <p className="text-xs text-kalvium-muted truncate">{item.userEmail}</p>
                      </div>
                      <span className="text-[11px] text-kalvium-muted tabular-nums shrink-0">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Recent"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {renderCertificateBadge(item.certificateType, item.hasWonPrize, item.awardTitle)}
                      {item.isTeamEvent && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text">
                          <Users size={12} aria-hidden="true" />
                          <span>{item.teamName || "Team"}</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                        {item.eventTitle || "Campus event"}
                      </h3>
                      {(item.eventDate || item.eventVenue) && (
                        <p className="text-xs text-kalvium-muted mt-1 flex items-center gap-3 flex-wrap">
                          {item.eventDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" aria-hidden="true" />
                              {item.eventDate}
                            </span>
                          )}
                          {item.eventVenue && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" aria-hidden="true" />
                              {item.eventVenue}
                            </span>
                          )}
                        </p>
                      )}
                    </div>

                    {item.isTeamEvent && item.teammates && item.teammates.length > 0 && (
                      <p className="text-xs text-kalvium-muted bg-kalvium-surface-alt/60 dark:bg-kalvium-dark-surface-alt/50 px-3 py-2 rounded-xl">
                        Team:{" "}
                        {item.teammates
                          .map((m: any) => (m.role ? `${m.name} (${m.role})` : m.name))
                          .join(", ")}
                      </p>
                    )}

                    {(item.projectTitle || item.notes) && (
                      <p className="text-xs text-kalvium-muted">
                        {item.projectTitle ? <strong className="text-kalvium-text dark:text-kalvium-dark-text mr-1">{item.projectTitle}:</strong> : null}
                        {item.notes || ""}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-between gap-2 text-xs">
                    {item.certificateUrl ? (
                      item.certificateUrl.toLowerCase().includes(".pdf") ? (
                        <a
                          href={item.certificateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-kalvium-coral hover:underline"
                        >
                          <FileText size={13} aria-hidden="true" />
                          <span>Open PDF</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewMedia({
                              url: item.certificateUrl,
                              title: `${item.userName} — ${item.awardTitle || item.certificateType || "Certificate"}`,
                              isPdf: false,
                            })
                          }
                          className="inline-flex items-center gap-1.5 font-semibold text-kalvium-coral hover:underline"
                        >
                          <ImageIcon size={13} aria-hidden="true" />
                          <span>View certificate</span>
                        </button>
                      )
                    ) : (
                      <span className="text-kalvium-muted">No file attached</span>
                    )}

                    <Link
                      href={`/events/${item.eventId}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-kalvium-muted hover:text-kalvium-coral font-medium"
                    >
                      <span>Event</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {selectedEvent && (
        <DeclineReasonModal
          isOpen={declineModalOpen}
          onClose={() => setDeclineModalOpen(false)}
          onConfirmDecline={handleConfirmDecline}
          eventTitle={selectedEvent.title}
        />
      )}

      {attendeesEvent && (
        <EventAttendeesModal
          isOpen={Boolean(attendeesEvent)}
          onClose={() => setAttendeesEvent(null)}
          eventId={attendeesEvent.id}
          eventTitle={attendeesEvent.title}
          eventDate={attendeesEvent.date}
          eventVenue={attendeesEvent.venue}
        />
      )}

      {editModalEvent && (
        <EditEventModal
          isOpen={Boolean(editModalEvent)}
          onClose={() => setEditModalEvent(null)}
          event={editModalEvent}
          userRole="CAMPUS_MANAGER"
          onSuccess={() => {
            showNotice("success", "Event details updated.");
            fetchPendingQueue();
            fetchHistory();
          }}
        />
      )}

      {previewMedia && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#17140F]/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white dark:bg-kalvium-dark-surface rounded-2xl overflow-hidden border border-kalvium-border dark:border-kalvium-dark-border shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-between gap-4">
              <h4 className="text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
                {previewMedia.title}
              </h4>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewMedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition"
                >
                  Open in tab
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewMedia(null)}
                  aria-label="Close preview"
                  className="p-1.5 rounded-full hover:bg-kalvium-surface-alt text-kalvium-muted hover:text-kalvium-text transition"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewMedia.url}
                alt={previewMedia.title}
                className="max-w-full max-h-[75vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FieldBlock({
  label,
  confidence,
  highlight = false,
  hint,
  children,
}: {
  label: string;
  confidence?: ConfidenceLevel | string;
  highlight?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`p-3 rounded-xl border space-y-1.5 ${
        highlight
          ? "bg-kalvium-warning-tint/60 dark:bg-kalvium-dark-warning-tint border-kalvium-warning-border dark:border-kalvium-warning/40"
          : "bg-kalvium-surface-alt/50 dark:bg-kalvium-dark-surface-alt/40 border-kalvium-border dark:border-kalvium-dark-border"
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-kalvium-muted dark:text-kalvium-dark-muted">{label}</span>
        {renderConfidenceBadge(confidence)}
      </div>
      {children}
      {hint && <p className="text-[11px] font-medium text-kalvium-warning pt-0.5">{hint}</p>}
    </div>
  );
}

function HistoryEventRow({
  entry,
  confirmDeleteId,
  onSetConfirmDelete,
  onDelete,
  onEdit,
  onViewAttendees,
}: {
  entry: any;
  confirmDeleteId: string | null;
  onSetConfirmDelete: (id: string | null) => void;
  onDelete: (id: string) => void;
  onEdit: (event: any) => void;
  onViewAttendees: (event: { id: string; title: string; date?: string; venue?: string }) => void;
}) {
  const ev = entry.event;
  return (
    <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-4 min-w-0">
        <PosterThumb posterUrl={ev?.posterUrl} title={ev?.title || "Event"} />
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success px-2 py-0.5 rounded-md">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              <span>Approved</span>
            </span>
            {ev?.isModified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning px-2 py-0.5 rounded-md">
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>Updated</span>
              </span>
            )}
            <span className="text-[11px] text-kalvium-muted">{ev?.category}</span>
          </div>
          <h4 className="text-sm sm:text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
            {ev?.title}
          </h4>
          <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
            {ev?.endDate && ev.endDate !== ev.date ? `${ev.date} to ${ev.endDate}` : ev?.date} · {ev?.venue}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap shrink-0 self-end sm:self-center">
        {ev && (
          <button
            type="button"
            onClick={() => onEdit(ev)}
            className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full border border-kalvium-border dark:border-kalvium-dark-border text-xs font-medium text-kalvium-text dark:text-kalvium-dark-text hover:border-kalvium-coral hover:text-kalvium-coral transition"
          >
            <Edit3 className="w-3 h-3" aria-hidden="true" />
            <span>Edit</span>
          </button>
        )}
        {ev?.id && (
          <button
            type="button"
            onClick={() =>
              onViewAttendees({
                id: ev.id,
                title: ev.title,
                date: ev.date,
                venue: ev.venue,
              })
            }
            className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral hover:bg-kalvium-coral hover:text-white text-xs font-semibold transition tabular-nums"
          >
            <Users className="w-3 h-3" aria-hidden="true" />
            <span>{ev.enrolledCount || 0}</span>
          </button>
        )}
        {ev?.id && (
          <Link
            href={`/events/${ev.id}`}
            className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full text-xs font-medium text-kalvium-muted hover:text-kalvium-coral transition"
          >
            <span>View</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </Link>
        )}
        {ev?.id &&
          (confirmDeleteId === ev.id ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDelete(ev.id)}
                className="min-h-[32px] px-3 rounded-full text-xs font-semibold bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => onSetConfirmDelete(null)}
                className="min-h-[32px] px-3 rounded-full text-xs font-medium text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSetConfirmDelete(ev.id)}
              aria-label={`Delete ${ev.title}`}
              title="Delete event"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border transition"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ))}
      </div>
    </div>
  );
}

function renderCertificateBadge(type?: string, hasWon?: boolean, awardTitle?: string) {
  if (hasWon) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint text-kalvium-warning">
        <Trophy size={12} aria-hidden="true" />
        <span>{awardTitle || "Award winner"}</span>
      </span>
    );
  }
  const label =
    type === "WINNER"
      ? "Winner"
      : type === "RUNNER_UP"
      ? "Runner up"
      : type === "SPECIAL_MENTION"
      ? "Special mention"
      : type === "MERIT"
      ? "Merit"
      : "Participation";
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral">
      <Award size={12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function renderConfidenceBadge(level?: ConfidenceLevel | string) {
  if (level === "MANUAL") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kalvium-coral">
        <PenTool className="w-3 h-3" aria-hidden="true" />
        <span>Manual</span>
      </span>
    );
  }
  if (level === "HIGH") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kalvium-success">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        <span>High</span>
      </span>
    );
  }
  if (level === "MEDIUM") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kalvium-warning">
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
        <span>Check</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kalvium-coral">
      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
      <span>Verify</span>
    </span>
  );
}
