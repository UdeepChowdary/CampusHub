"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  MapPin,
  User,
  ArrowLeft,
  ExternalLink,
  Mail,
  Bookmark,
  BookmarkCheck,
  Flame,
  ShieldCheck,
  Sparkles,
  Users,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  Award,
  Edit3,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import CampusVerifiedBadge from "@/components/CampusVerifiedBadge";
import dynamic from "next/dynamic";
const ClashWarningModal = dynamic(() => import("@/components/ClashWarningModal"), { ssr: false });
const EventAttendeesModal = dynamic(() => import("@/components/EventAttendeesModal"), { ssr: false });
const RequestDeleteModal = dynamic(() => import("@/components/RequestDeleteModal"), { ssr: false });
const UploadCertificateModal = dynamic(() => import("@/components/UploadCertificateModal"), { ssr: false });
const EventHallOfFame = dynamic(() => import("@/components/EventHallOfFame"), { ssr: false });
const EditEventModal = dynamic(() => import("@/components/EditEventModal"), { ssr: false });
import MagneticButton from "@/components/MagneticButton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { isStartingSoon, getHumanCountdown, isEventPast, formatHumanEventDate, getEventDurationDays } from "@/lib/time";

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { success, warning, error: toastError } = useToast();
  const id = params?.id as string;

  const isManager = user?.role?.toUpperCase() === "CAMPUS_MANAGER";
  const isOrganizer = user?.role?.toUpperCase() === "ORGANIZER";
  const isStaffOrManager = isManager || isOrganizer;

  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Enrollment states
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrolledCount, setEnrolledCount] = useState<number>(0);
  const [enrolling, setEnrolling] = useState(false);
  const [attendeesModalOpen, setAttendeesModalOpen] = useState(false);

  // Deletion states
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit Event modal state
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Certificate & Hall of Fame states (Part 2)
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [refreshHallOfFame, setRefreshHallOfFame] = useState(0);

  const [clashModalOpen, setClashModalOpen] = useState(false);
  const [clashData, setClashData] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    fetchEvent();
    fetchEnrollmentStatus(id);
    if (!isStaffOrManager) {
      checkIfSaved();
    }
  }, [id, user, isStaffOrManager]);

  const fetchEnrollmentStatus = async (eventId: string) => {
    try {
      const res = await fetch(`/api/events/${eventId}/apply`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setIsEnrolled(Boolean(data.isEnrolled));
        if (typeof data.enrolledCount === "number") {
          setEnrolledCount(data.enrolledCount);
        }
      }
    } catch {
      // ignore
    }
  };

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${id}`);
      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Event not found or access denied.");
      } else {
        const data = await res.json();
        setEvent(data.event);
        if (typeof data.event?.enrolledCount === "number") {
          setEnrolledCount(data.event.enrolledCount);
        }
      }
    } catch (e: any) {
      setError(e.message || "Failed to load event.");
    } finally {
      setLoading(false);
    }
  };

  const checkIfSaved = async () => {
    if (!user || !id) return;
    try {
      const res = await fetch("/api/saved");
      if (res.ok) {
        const data = await res.json();
        const found = (data.events || []).some((e: any) => e.id === id);
        setIsSaved(found);
      }
    } catch {
      // ignore
    }
  };

  const handleApplyToggle = async () => {
    if (!user) {
      warning("Please sign in to apply for this event.");
      router.push(`/login?redirect=/events/${id}`);
      return;
    }

    setEnrolling(true);
    try {
      const method = isEnrolled ? "DELETE" : "POST";
      const res = await fetch(`/api/events/${id}/apply`, { method });
      if (res.ok) {
        const data = await res.json();
        setIsEnrolled(Boolean(data.isEnrolled));
        if (typeof data.enrolledCount === "number") {
          setEnrolledCount(data.enrolledCount);
        }
        if (data.isEnrolled) {
          success("✓ Application confirmed! You are officially enrolled in this event.");
        } else {
          success("Your enrollment has been withdrawn.");
        }
      } else {
        const err = await res.json();
        warning(err.error || "Failed to update enrollment.");
      }
    } catch {
      warning("Network error while submitting application.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleSaveToggle = async () => {
    if (!user) {
      warning("Please sign in to save events to your schedule.");
      router.push(`/login?redirect=/events/${event.id}`);
      return;
    }

    if (isSaved) {
      executeSave(false);
      return;
    }

    // Pre-check for clash
    setSaving(true);
    try {
      const clashRes = await fetch("/api/saved/check-clash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });

      if (clashRes.ok) {
        const data = await clashRes.json();
        if (data.hasClash && data.conflictingEvent) {
          setClashData(data);
          setClashModalOpen(true);
          setSaving(false);
          return;
        }
      }

      await executeSave(true);
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  };

  const executeSave = async (targetState: boolean) => {
    setSaving(true);
    try {
      const res = await fetch("/api/saved/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsSaved(data.saved);
        if (data.saved) {
          success("Event saved to your personal schedule!");
        } else {
          success("Event removed from your schedule.");
        }
      }
    } catch {
      toastError("Failed to update saved events.");
    } finally {
      setSaving(false);
      setClashModalOpen(false);
    }
  };

  const handleDeleteEvent = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/organizer/events/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        success("Event deleted permanently.");
        router.push("/events");
      } else {
        const data = await res.json();
        toastError(data.error || "Failed to delete event.");
      }
    } catch {
      toastError("Network error while deleting event.");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-kalvium-bg dark:bg-kalvium-dark-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-3 border-kalvium-coral border-t-transparent animate-spin" />
          <p className="text-xs font-mono uppercase tracking-wider text-kalvium-muted">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-kalvium-bg dark:bg-kalvium-dark-bg flex items-center justify-center p-4">
        <div className="text-center max-w-md bg-white dark:bg-kalvium-dark-surface p-8 rounded-3xl border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium">
          <h2 className="text-xl font-bold font-display text-kalvium-text dark:text-kalvium-dark-text mb-2">Notice</h2>
          <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted mb-6">{error || "Event not found"}</p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-kalvium-coral text-white text-xs font-semibold hover:bg-kalvium-coral-hover transition"
          >
            <ArrowLeft size={14} />
            <span>Back to Discovery Feed</span>
          </Link>
        </div>
      </div>
    );
  }

  const isPast = isEventPast(event.date, event.endTime, undefined, event.startTime, event.endDate);
  const startingSoon = !isPast && isStartingSoon(event.date, event.startTime, undefined, event.endTime, event.endDate);
  const countdown = getHumanCountdown(event.date, event.startTime, undefined, event.endTime, event.endDate);
  const isMultiDay = Boolean(event.isMultiDay || (event.endDate && event.endDate !== event.date));

  const isOwner = Boolean(user?.id && (event.organizerId === user.id || event.organizer?.id === user.id));
  const canEdit = isManager || isOwner || isOrganizer;

  // Modification indicators
  const isModified = Boolean(event.isModified) || (Array.isArray(event.recentChanges) && event.recentChanges.length > 0);
  const dateWasModified = event.recentChanges?.some((c: any) => c.field === "date" || c.field === "endDate" || c.field === "startTime" || c.field === "endTime");
  const venueWasModified = event.recentChanges?.some((c: any) => c.field === "venue");

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Back button */}
      <Link
        href="/events"
        className="group inline-flex items-center gap-2 text-xs font-semibold text-kalvium-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text mb-8 transition duration-200"
      >
        <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
        <span>Back to Events</span>
      </Link>

      {/* Poster Hero */}
      <motion.div
        initial={{ clipPath: "inset(0 0 100% 0)" }}
        animate={{ clipPath: "inset(0 0 0% 0)" }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full flex justify-center overflow-hidden rounded-3xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-md"
      >
        <img
          src={event.posterUrl}
          alt={event.title}
          className="w-full h-auto max-h-[600px] object-contain"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-4 left-4 flex items-center gap-2 flex-wrap">
          <span className="rounded-full bg-white/90 dark:bg-kalvium-dark-surface/90 px-3 py-1 text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text backdrop-blur border border-kalvium-border dark:border-kalvium-dark-border shadow-xs">
            {event.category}
          </span>
          {isMultiDay && (
            <span className="rounded-full bg-purple-600/90 text-white px-3 py-1 text-xs font-bold shadow-xs backdrop-blur border border-purple-400/40">
              {getEventDurationDays(event.date, event.endDate)} Days
            </span>
          )}
          {isModified && (
            <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white flex items-center gap-1 shadow-xs animate-fade-in">
              <RefreshCw size={12} className="shrink-0" />
              <span>{dateWasModified ? "Rescheduled" : venueWasModified ? "Venue Changed" : "Updated Details"}</span>
            </span>
          )}
          {isPast && (
            <span className="rounded-full bg-kalvium-surface-alt/90 dark:bg-kalvium-dark-surface/90 px-3 py-1 text-xs font-bold text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border shadow-xs backdrop-blur">
              Past Event
            </span>
          )}
          {event.status === "APPROVED" && <CampusVerifiedBadge animate />}
        </div>
      </motion.div>

      {/* Main Details */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } } }}
        className="mt-8 space-y-8"
      >
        {/* Title and Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div>
            {isPast ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt px-3 py-1 text-xs font-bold text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border mb-3">
                <span>Past Event • Concluded</span>
              </span>
            ) : startingSoon ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint px-3 py-1 text-xs font-bold text-kalvium-coral border border-kalvium-coral/30 mb-3">
                <Flame size={14} className="animate-pulse" />
                <span>Starting soon ({countdown})</span>
              </span>
            ) : null}
            <h1 className="font-display text-display-lg font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-tight">
              {event.title}
            </h1>
            <p className="mt-2 text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
              Organized by <span className="text-kalvium-text dark:text-kalvium-dark-text font-semibold">{event.organizerName || event.organizer?.name || "Campus Club"}</span>
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3 flex-wrap">
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="rounded-full px-5 py-2.5 text-xs font-bold flex items-center gap-2 bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition active:scale-95 shadow-soft-xs"
                title={isManager ? "Direct edit event details (Campus Manager)" : "Edit event details & request manager verification"}
              >
                <Edit3 size={15} />
                <span>{isManager ? "Direct Edit Details" : "Edit Event Details"}</span>
              </button>
            )}

            {isManager ? (
              <>
                <button
                  type="button"
                  onClick={() => setAttendeesModalOpen(true)}
                  className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition active:scale-95 shadow-soft-xs"
                >
                  <Users size={15} className="text-kalvium-coral" />
                  <span>Roster ({enrolledCount})</span>
                </button>
                <Link
                  href="/dashboard/manager"
                  className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition active:scale-95"
                >
                  <ShieldCheck size={15} className="text-kalvium-success" />
                  <span>Manager Portal</span>
                </Link>
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5 animate-fade-in">
                    <span className="text-xs text-kalvium-coral font-medium">Delete?</span>
                    <button
                      onClick={handleDeleteEvent}
                      disabled={deleting}
                      className="px-3 py-2 rounded-full text-xs font-bold bg-kalvium-coral text-white transition active:scale-95 shadow-sm"
                    >
                      {deleting ? "Deleting…" : "Yes, Delete"}
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2 rounded-full text-xs font-bold bg-kalvium-surface-alt text-kalvium-muted border border-kalvium-border transition"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border border-kalvium-border hover:border-kalvium-coral hover:text-kalvium-coral bg-white dark:bg-kalvium-dark-surface text-kalvium-muted transition active:scale-95"
                    title="Permanently Delete Event (Manager Action)"
                  >
                    <Trash2 size={15} />
                    <span>Delete Event</span>
                  </button>
                )}
              </>
            ) : isOrganizer ? (
              <>
                <button
                  type="button"
                  onClick={() => setAttendeesModalOpen(true)}
                  className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition active:scale-95 shadow-soft-xs"
                >
                  <Users size={15} className="text-kalvium-coral" />
                  <span>Roster ({enrolledCount})</span>
                </button>
                <Link
                  href="/dashboard/organizer"
                  className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition active:scale-95"
                >
                  <Sparkles size={15} className="text-kalvium-coral" />
                  <span>Organizer Portal</span>
                </Link>
                {event.deletionRequested ? (
                  <span className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                    <AlertTriangle size={15} />
                    <span>Deletion Requested</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(true)}
                    className="rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border border-kalvium-border hover:border-kalvium-coral hover:text-kalvium-coral bg-white dark:bg-kalvium-dark-surface text-kalvium-muted transition active:scale-95"
                    title="Request Event Deletion from Campus Manager"
                  >
                    <Trash2 size={15} />
                    <span>Request Deletion</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={handleApplyToggle}
                  disabled={enrolling || isPast}
                  className={`rounded-full px-6 py-3 text-sm font-bold flex items-center gap-2 transition active:scale-95 shadow-soft-xs disabled:opacity-60 disabled:cursor-not-allowed ${
                    isEnrolled
                      ? "bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success border border-kalvium-success/40 hover:bg-kalvium-success hover:text-white"
                      : isPast
                      ? "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted border border-kalvium-border"
                      : "bg-kalvium-coral text-white hover:bg-kalvium-coral-hover shadow-md shadow-kalvium-coral/25"
                  }`}
                >
                  {enrolling ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0" />
                      <span>Applying…</span>
                    </>
                  ) : isPast ? (
                    <span>Event Concluded</span>
                  ) : isEnrolled ? (
                    <>
                      <CheckCircle2 size={16} />
                      <span>✓ Enrolled • Withdraw</span>
                    </>
                  ) : (
                    <>
                      <Users size={16} />
                      <span>Apply / Enroll Now</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleSaveToggle}
                  disabled={saving}
                  className={`rounded-full px-5 py-3 text-xs font-semibold flex items-center gap-2 transition active:scale-95 border ${
                    isSaved
                      ? "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-coral border-kalvium-coral/30 hover:bg-kalvium-coral-tint"
                      : "bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:bg-kalvium-surface-alt"
                  }`}
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck size={15} className="fill-kalvium-coral text-kalvium-coral" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Bookmark size={15} />
                      <span>Save</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setCertModalOpen(true)}
                  className="rounded-full px-5 py-3 text-xs font-semibold flex items-center gap-2 transition active:scale-95 border border-kalvium-coral/30 bg-kalvium-coral/10 hover:bg-kalvium-coral text-kalvium-coral hover:text-white"
                  title="Upload Certificate of Participation or Award"
                >
                  <Award size={15} />
                  <span>Upload Certificate</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Modification Notice Banner if Event Details Were Corrected */}
        {isModified && (
          <div className="p-5 rounded-3xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 shadow-kalvium-sm space-y-4 animate-fade-in">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                <RefreshCw size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                    Important Notice: Event Details Were Corrected &amp; Verified
                  </h3>
                  {event.lastModifiedAt && (
                    <span className="text-xs text-amber-800/80 dark:text-amber-300 font-medium">
                      • {new Date(event.lastModifiedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  )}
                </div>
                {event.modificationNote && (
                  <p className="text-xs text-amber-900 dark:text-amber-200 mt-1 italic leading-relaxed">
                    &quot;{event.modificationNote}&quot;
                  </p>
                )}
              </div>
            </div>

            {/* Changes Breakdown Table */}
            {Array.isArray(event.recentChanges) && event.recentChanges.length > 0 && (
              <div className="pt-3 border-t border-amber-500/20 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 block">
                  Summary of Corrected Details:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {event.recentChanges.map((change: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/80 dark:bg-kalvium-dark-surface/80 text-xs border border-amber-500/20 shadow-2xs">
                      <span className="font-bold text-kalvium-text dark:text-kalvium-dark-text shrink-0">
                        {change.label || change.field}:
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0 text-right">
                        <span className="line-through text-kalvium-muted text-[11px] truncate max-w-[120px]">
                          {change.oldValue}
                        </span>
                        <ArrowRight size={13} className="text-kalvium-coral shrink-0" />
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 truncate max-w-[160px]">
                          {change.newValue}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pending Modification Notice for Organizer / Manager */}
        {event?.modificationRequested && (
          <div className="p-5 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2 animate-fade-in shadow-kalvium-sm">
            <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
              <AlertTriangle size={16} />
              <span>Modification Request Pending Campus Manager Approval</span>
            </div>
            <p className="text-kalvium-text dark:text-kalvium-dark-text">
              <strong>Stated Reason:</strong> {event.modificationReason || "Corrected event details"}
            </p>
          </div>
        )}

        {/* Info Grid with Correction Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-kalvium-dark-surface rounded-2xl p-4 border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="flex items-center gap-2 text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">
                <Calendar size={14} className="text-kalvium-coral" />
                {isMultiDay ? "Date (Multi-Day)" : "Date"}
              </span>
              {isMultiDay ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                  {getEventDurationDays(event.date, event.endDate)} Days
                </span>
              ) : dateWasModified ? (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  Corrected Date
                </span>
              ) : null}
            </div>
            <p className="font-display font-semibold text-kalvium-text dark:text-kalvium-dark-text">
              {isMultiDay ? formatHumanEventDate(event.date, event.endDate) : event.date}
            </p>
            <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
              {isMultiDay ? `${event.date} to ${event.endDate}` : countdown}
            </p>
          </div>

          <div className="bg-white dark:bg-kalvium-dark-surface rounded-2xl p-4 border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-sm">
            <span className="flex items-center gap-2 text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted mb-1">
              <Clock size={14} className="text-kalvium-coral" />
              Time Window
            </span>
            <p className="font-display font-semibold text-kalvium-text dark:text-kalvium-dark-text">{event.startTime} – {event.endTime}</p>
            <p className="text-xs text-kalvium-success font-medium mt-0.5">Clash protected</p>
          </div>

          <div className="bg-white dark:bg-kalvium-dark-surface rounded-2xl p-4 border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="flex items-center gap-2 text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted">
                <MapPin size={14} className="text-kalvium-success" />
                Campus Venue
              </span>
              {venueWasModified && (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  New Venue
                </span>
              )}
            </div>
            <p className="font-display font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">{event.venue}</p>
            <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">On campus</p>
          </div>

          <div className="bg-white dark:bg-kalvium-dark-surface rounded-2xl p-4 border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-sm">
            <span className="flex items-center gap-2 text-xs font-medium text-kalvium-muted dark:text-kalvium-dark-muted mb-1">
              <Users size={14} className="text-kalvium-coral" />
              Applications
            </span>
            <p className="font-display font-semibold text-kalvium-text dark:text-kalvium-dark-text">
              {enrolledCount} Student{enrolledCount === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5">
              {isEnrolled ? "✓ You are enrolled" : "Enrolled attendees"}
            </p>
          </div>
        </div>

        {/* Summary & Description */}
        <div className="bg-white dark:bg-kalvium-dark-surface rounded-3xl p-6 sm:p-8 space-y-6 border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium-sm">
          <div>
            <h2 className="font-display text-lg font-bold text-kalvium-text dark:text-kalvium-dark-text mb-2">About this event</h2>
            <p className="text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed font-normal">
              {event.description || event.summary}
            </p>
          </div>

          {event.summary && event.summary !== event.description && (
            <div className="rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt p-4 border border-kalvium-border dark:border-kalvium-dark-border">
              <h3 className="text-xs font-sans font-bold uppercase tracking-wider text-kalvium-muted dark:text-kalvium-dark-muted mb-1">
                AI Structured Summary
              </h3>
              <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">{event.summary}</p>
            </div>
          )}

          {/* Registration Link */}
          {event.registrationUrl &&
            event.registrationUrl !== "Not specified" &&
            (event.registrationUrl.startsWith("http://") || event.registrationUrl.startsWith("https://")) && (
              <div className="pt-2">
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-kalvium-coral text-white font-semibold text-xs hover:bg-kalvium-coral-hover transition duration-200 shadow-soft-xs active:scale-95"
                >
                  <ExternalLink size={14} />
                  <span>Official Registration Link</span>
                </a>
              </div>
            )}

          {/* Tags */}
          {event.tags && (
            <div className="pt-4 border-t border-kalvium-border dark:border-kalvium-dark-border flex flex-wrap gap-2">
              {(Array.isArray(event.tags) ? event.tags : event.tags.split(",")).map((tag: string) => (
                <span
                  key={tag}
                  className="rounded-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt px-3 py-1 text-xs text-kalvium-muted dark:text-kalvium-dark-muted border border-kalvium-border dark:border-kalvium-dark-border"
                >
                  #{tag.trim()}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Hall of Fame & Participants Showcase */}
        <div className="pt-2">
          <EventHallOfFame
            eventId={event.id}
            eventTitle={event.title}
            canUpload={Boolean(user)}
            onOpenUploadModal={() => setCertModalOpen(true)}
            refreshTrigger={refreshHallOfFame}
          />
        </div>
      </motion.div>

      {/* Clash Warning Modal */}
      {clashData && (
        <ClashWarningModal
          isOpen={clashModalOpen}
          onClose={() => setClashModalOpen(false)}
          onConfirmSave={() => executeSave(true)}
          conflictingEvent={clashData.conflictingEvent}
          currentEvent={{
            title: event.title,
            startTime: event.startTime,
            endTime: event.endTime,
            venue: event.venue,
            date: event.date,
          }}
          overlapStr={clashData.overlap?.formatted || "Direct Overlap"}
        />
      )}

      {/* Attendee Roster Modal */}
      <EventAttendeesModal
        isOpen={attendeesModalOpen}
        onClose={() => setAttendeesModalOpen(false)}
        eventId={id}
        eventTitle={event.title}
        eventDate={event.date}
        eventVenue={event.venue}
      />

      {/* Edit / Modify Event Modal */}
      <EditEventModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        event={event}
        userRole={user?.role}
        onSuccess={(updated) => {
          if (updated) {
            setEvent(updated);
          } else {
            fetchEvent();
          }
        }}
      />

      {/* Organizer Request Deletion Modal */}
      {event && (
        <RequestDeleteModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          eventId={event.id}
          eventTitle={event.title}
          eventDate={event.date}
          eventVenue={event.venue}
          onSuccess={() => {
            fetchEvent();
          }}
        />
      )}

      {/* Upload Certificate & Achievements Modal (Part 2) */}
      {event && (
        <UploadCertificateModal
          isOpen={certModalOpen}
          onClose={() => setCertModalOpen(false)}
          eventId={event.id}
          eventTitle={event.title}
          eventDate={event.date}
          eventVenue={event.venue}
          onSuccess={() => {
            setRefreshHallOfFame((prev) => prev + 1);
            fetchEnrollmentStatus(event.id);
          }}
        />
      )}
    </div>
  );
}
