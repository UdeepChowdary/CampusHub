"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  X,
  Calendar,
  Clock,
  MapPin,
  User,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Flame,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
  Trash2,
  AlertTriangle,
  Award,
  Edit3,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import CampusVerifiedBadge from "./CampusVerifiedBadge";
import dynamic from "next/dynamic";
const ClashWarningModal = dynamic(() => import("./ClashWarningModal"), { ssr: false });
const EventAttendeesModal = dynamic(() => import("./EventAttendeesModal"), { ssr: false });
const RequestDeleteModal = dynamic(() => import("./RequestDeleteModal"), { ssr: false });
const UploadCertificateModal = dynamic(() => import("./UploadCertificateModal"), { ssr: false });
const EventHallOfFame = dynamic(() => import("./EventHallOfFame"), { ssr: false });
const EditEventModal = dynamic(() => import("./EditEventModal"), { ssr: false });
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { useRouter } from "next/navigation";
import { isStartingSoon, getHumanCountdown, isEventPast, formatHumanEventDate, getEventDurationDays } from "@/lib/time";

import { EventCardData } from "./EventCard";

interface EventDetailDrawerProps {
  event: EventCardData | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveToggle?: (eventId: string, isSaved: boolean) => void;
}

export default function EventDetailDrawer({
  event,
  isOpen,
  onClose,
  onSaveToggle,
}: EventDetailDrawerProps) {
  const { user } = useAuth();
  const router = useRouter();
  const { success, error: toastError } = useToast();
  
  // Local active event state (updates in-place when edited)
  const [currentEvent, setCurrentEvent] = useState<any>(event);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Enrollment states
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrolledCount, setEnrolledCount] = useState<number>(0);
  const [enrolling, setEnrolling] = useState(false);
  const [attendeesModalOpen, setAttendeesModalOpen] = useState(false);

  // Deletion states
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [requestDeleteModalOpen, setRequestDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit Event modal state
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Certificate & Hall of Fame states (Part 2)
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [refreshHallOfFame, setRefreshHallOfFame] = useState(0);
  const [userParticipation, setUserParticipation] = useState<any>(null);

  const [clashModalOpen, setClashModalOpen] = useState(false);
  const [clashData, setClashData] = useState<any>(null);

  useEffect(() => {
    setCurrentEvent(event);
  }, [event]);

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

  const fetchUserParticipation = async (eventId: string) => {
    if (!user) {
      setUserParticipation(null);
      return;
    }
    try {
      const res = await fetch(`/api/events/${eventId}/participation`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.hasSubmitted && data.participation) {
          setUserParticipation(data.participation);
        } else {
          setUserParticipation(null);
        }
      }
    } catch {
      setUserParticipation(null);
    }
  };

  const handleOpenCertModal = () => {
    if (!user) {
      router.push(`/login?redirect=/events/${currentEvent?.id || ""}`);
      onClose();
      return;
    }
    setCertModalOpen(true);
  };

  useEffect(() => {
    if (currentEvent) {
      setIsSaved(Boolean(currentEvent.isSaved));
      setIsEnrolled(Boolean(currentEvent.isEnrolled));
      setEnrolledCount(typeof currentEvent.enrolledCount === "number" ? currentEvent.enrolledCount : 0);
      fetchEnrollmentStatus(currentEvent.id);
      fetchUserParticipation(currentEvent.id);
    }
  }, [currentEvent, user]);

  // Close child modals or drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        if (editModalOpen) {
          setEditModalOpen(false);
          return;
        }
        if (certModalOpen) {
          setCertModalOpen(false);
          return;
        }
        if (attendeesModalOpen) {
          setAttendeesModalOpen(false);
          return;
        }
        if (requestDeleteModalOpen) {
          setRequestDeleteModalOpen(false);
          return;
        }
        if (!clashModalOpen) {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, editModalOpen, certModalOpen, attendeesModalOpen, requestDeleteModalOpen, clashModalOpen, onClose]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !currentEvent) return null;

  const isPast = Boolean(currentEvent.isPast) || isEventPast(currentEvent.date, currentEvent.endTime, undefined, currentEvent.startTime, currentEvent.endDate);
  const startingSoon = !isPast && isStartingSoon(currentEvent.date, currentEvent.startTime, undefined, currentEvent.endTime, currentEvent.endDate);
  const countdownText = getHumanCountdown(currentEvent.date, currentEvent.startTime, undefined, currentEvent.endTime, currentEvent.endDate);
  const isMultiDay = Boolean(currentEvent.isMultiDay || (currentEvent.endDate && currentEvent.endDate !== currentEvent.date));

  const isManager = user?.role?.toUpperCase() === "CAMPUS_MANAGER";
  const isOrganizer = user?.role?.toUpperCase() === "ORGANIZER";
  const isOwner = Boolean(user?.id && (currentEvent.organizerId === user.id || currentEvent.organizer?.id === user.id));
  const canEdit = isManager || isOwner || isOrganizer;
  const isStaffOrManager = isManager || isOrganizer;

  // Modification indicators
  const isModified = Boolean(currentEvent.isModified) || (Array.isArray(currentEvent.recentChanges) && currentEvent.recentChanges.length > 0);
  const dateWasModified = currentEvent.recentChanges?.some((c: any) => c.field === "date" || c.field === "startTime" || c.field === "endTime");
  const venueWasModified = currentEvent.recentChanges?.some((c: any) => c.field === "venue");

  const handleSaveClick = async () => {
    if (isStaffOrManager) return;

    if (!user) {
      router.push(`/login?redirect=/events/${currentEvent.id}`);
      onClose();
      return;
    }

    if (isSaved) {
      executeToggle(false);
      return;
    }

    // Pre-check for clash
    setSaving(true);
    try {
      const res = await fetch("/api/saved/check-clash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: currentEvent.id }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.hasClash && data.conflictingEvent) {
          setClashData(data);
          setClashModalOpen(true);
          setSaving(false);
          return;
        }
      }

      await executeToggle(true);
    } catch {
      toastError("Failed to check schedule conflicts.");
      setSaving(false);
    }
  };

  const executeToggle = async (targetState: boolean) => {
    setSaving(true);
    try {
      const res = await fetch("/api/saved/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: currentEvent.id }),
      });

      if (res.ok) {
        const data = await res.json();
        setIsSaved(data.saved);
        if (onSaveToggle) {
          onSaveToggle(currentEvent.id, data.saved);
        }
        success(data.saved ? "Event added to your personal schedule!" : "Event removed from your schedule.");
      } else {
        const err = await res.json();
        toastError(err.error || "Failed to update schedule.");
      }
    } catch {
      toastError("Network error while updating schedule.");
    } finally {
      setSaving(false);
      setClashModalOpen(false);
    }
  };

  const handleApplyClick = async () => {
    if (!user) {
      router.push(`/login?redirect=/events/${currentEvent.id}`);
      onClose();
      return;
    }

    setEnrolling(true);
    try {
      const method = isEnrolled ? "DELETE" : "POST";
      const res = await fetch(`/api/events/${currentEvent.id}/apply`, { method });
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
        toastError(err.error || "Failed to update enrollment.");
      }
    } catch {
      toastError("Network error while updating enrollment.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleManagerDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/organizer/events/${currentEvent.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        success("Event deleted permanently.");
        onClose();
        router.refresh();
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

  return (
    <>
      <div
        className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/40 backdrop-blur-sm animate-fade-in"
        data-lenis-prevent="true"
      >
        {/* Backdrop click to close */}
        <div className="absolute inset-0" onClick={onClose} />

        {/* Slide-over Drawer Panel */}
        <div
          className="relative w-full max-w-xl bg-white dark:bg-kalvium-dark-surface border-l border-kalvium-border dark:border-kalvium-dark-border shadow-2xl h-full max-h-screen flex flex-col z-10 animate-slide-left overflow-hidden"
          data-lenis-prevent="true"
        >
          {/* Top Bar */}
          <div className="shrink-0 bg-white/95 dark:bg-kalvium-dark-surface/95 backdrop-blur-md px-6 py-4 border-b border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-between z-20">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border">
                {currentEvent.category}
              </span>
              {isModified && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white flex items-center gap-1 shadow-xs">
                  <RefreshCw size={11} className="shrink-0" />
                  <span>{dateWasModified ? "Rescheduled" : venueWasModified ? "Venue Changed" : "Updated Details"}</span>
                </span>
              )}
              {isPast && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border">
                  Past Event
                </span>
              )}
              <CampusVerifiedBadge size="sm" />
            </div>

            <div className="flex items-center gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="px-3 py-1 rounded-full text-xs font-bold text-kalvium-coral hover:bg-kalvium-coral-tint dark:hover:bg-kalvium-dark-coral-tint border border-kalvium-coral/30 flex items-center gap-1.5 transition active:scale-95 shadow-2xs"
                  title="Modify or correct event details"
                >
                  <Edit3 size={13} />
                  <span>Edit Details</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-full text-kalvium-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text hover:bg-kalvium-surface-alt dark:hover:bg-kalvium-dark-surface-alt transition-colors active:scale-90"
                title="Close (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div
            className="p-6 space-y-6 flex-1 min-h-0 overflow-y-auto overscroll-contain pb-8 focus:outline-none"
            data-lenis-prevent="true"
          >
            {/* Poster Media Box */}
            <div className="relative rounded-2xl overflow-hidden bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border shadow-sm group">
              <Image
                src={currentEvent.posterUrl}
                alt={currentEvent.title}
                width={800}
                height={800}
                className="w-full h-auto object-contain max-h-[500px] transition-transform duration-500 ease-editorial group-hover:scale-[1.015]"
              />
              {isPast ? (
                <div className="absolute top-3 left-3">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-kalvium-surface-alt/90 dark:bg-kalvium-dark-surface/90 text-kalvium-muted border border-kalvium-border dark:border-kalvium-dark-border backdrop-blur flex items-center gap-1.5 shadow-xs">
                    <span>Past Event • Concluded</span>
                  </span>
                </div>
              ) : startingSoon ? (
                <div className="absolute top-3 left-3">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-kalvium-coral text-white flex items-center gap-1.5 shadow-md">
                    <Flame className="w-3.5 h-3.5 text-white fill-white" />
                    <span>Starting soon</span>
                  </span>
                </div>
              ) : null}
            </div>

            {/* Modification Notice Banner if Event Details Were Corrected */}
            {isModified && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 shadow-soft-xs space-y-3 animate-fade-in">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                    <RefreshCw size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                        Notice: Event Details Were Corrected &amp; Verified
                      </h4>
                      {currentEvent.lastModifiedAt && (
                        <span className="text-[10px] text-amber-700/80 dark:text-amber-400 font-medium">
                          • {new Date(currentEvent.lastModifiedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      )}
                    </div>
                    {currentEvent.modificationNote && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-1 italic">
                        &quot;{currentEvent.modificationNote}&quot;
                      </p>
                    )}
                  </div>
                </div>

                {/* What Changed Summary */}
                {Array.isArray(currentEvent.recentChanges) && currentEvent.recentChanges.length > 0 && (
                  <div className="pt-2 border-t border-amber-500/20 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 block">
                      Summary of Corrected Details:
                    </span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {currentEvent.recentChanges.map((change: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/80 dark:bg-kalvium-dark-surface/80 text-xs border border-amber-500/20 shadow-2xs">
                          <span className="font-semibold text-kalvium-text dark:text-kalvium-dark-text shrink-0">
                            {change.label || change.field}:
                          </span>
                          <div className="flex items-center gap-1.5 min-w-0 text-right">
                            <span className="line-through text-kalvium-muted text-[11px] truncate max-w-[120px]">
                              {change.oldValue}
                            </span>
                            <ArrowRight size={12} className="text-kalvium-coral shrink-0" />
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
            {currentEvent?.modificationRequested && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2 animate-fade-in">
                <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                  <AlertTriangle size={15} />
                  <span>Modification Request Pending Campus Manager Approval</span>
                </div>
                <p className="text-kalvium-text dark:text-kalvium-dark-text">
                  <strong>Stated Reason:</strong> {currentEvent.modificationReason || "Corrected event details"}
                </p>
              </div>
            )}

            {/* Event Title */}
            <div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-tight">
                {currentEvent.title}
              </h2>
              {currentEvent.summary && (
                <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-2 leading-relaxed font-normal">
                  {currentEvent.summary}
                </p>
              )}
            </div>

            {/* Core Metadata Grid */}
            <div className="space-y-3 py-4 border-y border-kalvium-border dark:border-kalvium-dark-border text-xs">
              <div className="flex items-start gap-3 text-kalvium-text dark:text-kalvium-dark-text">
                <Calendar className="w-4 h-4 text-kalvium-coral shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-kalvium-text dark:text-kalvium-dark-text flex items-center gap-1.5">
                    <span>{isMultiDay ? formatHumanEventDate(currentEvent.date, currentEvent.endDate) : countdownText}</span>
                    {isMultiDay && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                        {getEventDurationDays(currentEvent.date, currentEvent.endDate)} Days
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted flex items-center gap-1.5">
                    <span>{isMultiDay ? `${currentEvent.date} – ${currentEvent.endDate}` : `Date: ${currentEvent.date}`}</span>
                    {dateWasModified && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        Corrected Date
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 text-kalvium-text dark:text-kalvium-dark-text">
                <Clock className="w-4 h-4 text-kalvium-muted shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-kalvium-text dark:text-kalvium-dark-text">{currentEvent.startTime} – {currentEvent.endTime}</p>
                  <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">Scheduled campus time</p>
                </div>
              </div>

              <div className="flex items-start gap-3 text-kalvium-text dark:text-kalvium-dark-text">
                <MapPin className="w-4 h-4 text-kalvium-muted shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-kalvium-text dark:text-kalvium-dark-text flex items-center gap-1.5">
                    <span>{currentEvent.venue}</span>
                    {venueWasModified && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                        New Venue
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">Campus location</p>
                </div>
              </div>

              <div className="flex items-start gap-3 text-kalvium-text dark:text-kalvium-dark-text">
                <User className="w-4 h-4 text-kalvium-muted shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                    {currentEvent.organizerName || currentEvent.organizer?.name || "Campus Host"}
                  </p>
                  <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">Official host</p>
                </div>
              </div>

              <div className="flex items-start justify-between gap-3 text-kalvium-text dark:text-kalvium-dark-text pt-1">
                <div className="flex items-start gap-3">
                  <Users className="w-4 h-4 text-kalvium-coral shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-kalvium-text dark:text-kalvium-dark-text">
                      {enrolledCount} Student{enrolledCount === 1 ? "" : "s"} Enrolled
                    </p>
                    <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted">
                      {isEnrolled ? "✓ You are enrolled in this event" : "Open for student applications"}
                    </p>
                  </div>
                </div>
                {(isManager || isOrganizer) && (
                  <button
                    type="button"
                    onClick={() => setAttendeesModalOpen(true)}
                    className="px-3 py-1 rounded-full text-xs font-bold text-kalvium-coral bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint hover:bg-kalvium-coral hover:text-white transition shrink-0"
                  >
                    View Roster ({enrolledCount})
                  </button>
                )}
              </div>
            </div>

            {/* Certificate & Awards Quick Action Banner */}
            {userParticipation ? (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-kalvium-success/10 to-emerald-500/5 border border-emerald-500/30 shadow-soft-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-kalvium-success text-white flex items-center justify-center shrink-0 shadow-sm">
                      <ShieldCheck size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text">
                          ✓ Certificate &amp; Credentials on File
                        </h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-kalvium-success/20 text-kalvium-success uppercase tracking-wider">
                          Verified
                        </span>
                      </div>
                      <p className="text-[11px] text-kalvium-muted mt-0.5">
                        {userParticipation.hasWonPrize
                          ? `🏆 ${userParticipation.awardTitle || "Prize Winner"}`
                          : `Verified ${userParticipation.certificateType || "Participation"} Certificate`}
                        {userParticipation.teamName ? ` • Team: ${userParticipation.teamName}` : ""}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenCertModal}
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border hover:border-kalvium-coral hover:text-kalvium-coral transition active:scale-95 shadow-xs shrink-0"
                  >
                    Edit / Update
                  </button>
                </div>

                {userParticipation.certificateUrl && (
                  <div className="flex items-center justify-between pt-2 border-t border-emerald-500/20 text-xs">
                    <span className="text-[11px] text-kalvium-muted truncate">
                      Document verified in student campus portfolio
                    </span>
                    <a
                      href={userParticipation.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-kalvium-coral hover:underline shrink-0"
                    >
                      <span>View Certificate</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>
            ) : null}

            {/* Secondary Registration Link if available */}
            {currentEvent.registrationUrl &&
              currentEvent.registrationUrl !== "Not specified" &&
              (currentEvent.registrationUrl.startsWith("http://") ||
                currentEvent.registrationUrl.startsWith("https://")) && (
              <div>
                <a
                  href={currentEvent.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/50 text-kalvium-text dark:text-kalvium-dark-text font-medium transition-all duration-200 active:scale-[0.99] group text-xs"
                >
                  <span className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-kalvium-coral" />
                    <span>Official Registration Portal</span>
                  </span>
                  <span className="text-xs text-kalvium-coral font-semibold">
                    Open link →
                  </span>
                </a>
              </div>
            )}

            {/* Human Verification Stamp Notice */}
            <div className="p-4 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-xs text-kalvium-text dark:text-kalvium-dark-text space-y-1">
              <span className="text-xs font-semibold text-kalvium-text dark:text-kalvium-dark-text flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-kalvium-success" />
                Human Certified by Campus Leadership
              </span>
              <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                Extracted with AI and authenticated against original poster artwork by campus administration under the{" "}
                <Link href="/guidelines" className="text-kalvium-coral font-semibold hover:underline">
                  Campus Verification Standard
                </Link>
                .
              </p>
            </div>

            {/* Full Description */}
            {currentEvent.description && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-kalvium-muted dark:text-kalvium-dark-muted">
                  About this event
                </h3>
                <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed whitespace-pre-line">
                  {currentEvent.description}
                </p>
              </div>
            )}

            {/* Tags */}
            {currentEvent.tags && (
              <div className="pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(currentEvent.tags) ? currentEvent.tags : currentEvent.tags.split(",")).map((t: string) => (
                    <span
                      key={t}
                      className="px-3 py-1 rounded-full text-xs bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted dark:text-kalvium-dark-muted border border-kalvium-border dark:border-kalvium-dark-border font-medium"
                    >
                      #{t.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Hall of Fame & Participants Showcase */}
            <div className="pt-2">
              <EventHallOfFame
                eventId={currentEvent.id}
                eventTitle={currentEvent.title}
                canUpload={Boolean(user)}
                onOpenUploadModal={handleOpenCertModal}
                refreshTrigger={refreshHallOfFame}
                compact={true}
              />
            </div>

            {/* Deep link permalink */}
            <div className="pt-4 border-t border-kalvium-border dark:border-kalvium-dark-border text-center">
              <Link
                href={`/events/${currentEvent.id}`}
                className="text-xs text-kalvium-muted hover:text-kalvium-coral transition-colors font-medium"
              >
                Open dedicated permalink page ↗
              </Link>
            </div>
          </div>

          {/* Sticky Frosted-Glass Bottom Bar */}
          {isManager ? (
            <div className="shrink-0 sticky bottom-0 bg-white/95 dark:bg-kalvium-dark-surface/95 backdrop-blur-md px-6 py-4 border-t border-kalvium-border dark:border-kalvium-dark-border z-30 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition shadow-soft-xs active:scale-[0.98]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Direct Edit Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAttendeesModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition shadow-soft-xs active:scale-[0.98]"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Roster ({enrolledCount})</span>
                </button>
              </div>

              <Link
                href="/dashboard/manager"
                className="w-full py-2.5 px-5 rounded-full text-xs font-semibold flex items-center justify-center gap-2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition active:scale-[0.98]"
              >
                <ShieldCheck className="w-4 h-4 text-kalvium-success" />
                <span>Manager Verification Queue</span>
              </Link>
              {confirmDelete ? (
                <div className="flex items-center gap-2 p-2 rounded-2xl bg-kalvium-coral/10 border border-kalvium-coral/30">
                  <span className="text-xs font-semibold text-kalvium-coral flex-1">Delete permanently?</span>
                  <button
                    onClick={handleManagerDelete}
                    disabled={deleting}
                    className="px-3 py-1.5 rounded-full text-xs font-bold bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition shadow-sm"
                  >
                    {deleting ? "Deleting…" : "Yes, Delete"}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 rounded-full text-xs font-bold bg-white dark:bg-kalvium-dark-surface text-kalvium-muted border border-kalvium-border transition"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full py-2 px-5 rounded-full text-xs font-medium flex items-center justify-center gap-2 text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/50 transition active:scale-[0.98]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Event (Manager Action)</span>
                </button>
              )}
            </div>
          ) : isOrganizer ? (
            <div className="shrink-0 sticky bottom-0 bg-white/95 dark:bg-kalvium-dark-surface/95 backdrop-blur-md px-6 py-4 border-t border-kalvium-border dark:border-kalvium-dark-border z-30 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 bg-kalvium-coral text-white hover:bg-kalvium-coral-hover transition shadow-soft-xs active:scale-[0.98]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Event Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAttendeesModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition shadow-soft-xs active:scale-[0.98]"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Roster ({enrolledCount})</span>
                </button>
              </div>

              <Link
                href="/dashboard/organizer"
                className="w-full py-2.5 px-5 rounded-full text-xs font-semibold flex items-center justify-center gap-2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-text dark:text-kalvium-dark-text border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral transition active:scale-[0.98]"
              >
                <Sparkles className="w-4 h-4 text-kalvium-coral" />
                <span>Organizer Dashboard</span>
              </Link>
              {(currentEvent as any).deletionRequested ? (
                <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center justify-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Deletion Request Pending Review</span>
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRequestDeleteModalOpen(true)}
                  className="w-full py-2 px-5 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 text-kalvium-muted hover:text-kalvium-coral border border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral/50 transition active:scale-[0.98]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Request Deletion from Manager</span>
                </button>
              )}
            </div>
          ) : (
            <div className="shrink-0 sticky bottom-0 bg-white/95 dark:bg-kalvium-dark-surface/95 backdrop-blur-md px-6 py-4 border-t border-kalvium-border dark:border-kalvium-dark-border z-30 space-y-2">
              {isPast ? (
                <button
                  type="button"
                  onClick={handleOpenCertModal}
                  className="w-full py-3.5 px-5 rounded-full text-sm font-bold flex items-center justify-center gap-2 bg-kalvium-coral hover:bg-kalvium-coral-hover text-white shadow-md shadow-kalvium-coral/25 transition-all duration-200 active:scale-[0.98]"
                >
                  <Award className="w-4 h-4" />
                  <span>
                    {userParticipation
                      ? "✓ Certificate Uploaded • Edit Details"
                      : "Upload Event Certificate & Achievements"}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    onClick={handleApplyClick}
                    disabled={enrolling}
                    className={`w-full py-3.5 px-5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] shadow-soft-xs disabled:opacity-60 disabled:cursor-not-allowed ${
                      isEnrolled
                        ? "bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success border border-kalvium-success/40 hover:bg-kalvium-success hover:text-white"
                        : "bg-kalvium-coral hover:bg-kalvium-coral-hover text-white shadow-md shadow-kalvium-coral/25"
                    }`}
                  >
                    {enrolling ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0" />
                        <span>Processing Application…</span>
                      </>
                    ) : isEnrolled ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>✓ Enrolled • Click to Withdraw Application</span>
                      </>
                    ) : (
                      <>
                        <Users className="w-4 h-4" />
                        <span>Apply / Enroll for this Event</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleSaveClick}
                    disabled={saving}
                    className={`w-full py-2.5 px-5 rounded-full text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] border ${
                      isSaved
                        ? "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-coral border-kalvium-coral/30 hover:bg-kalvium-coral-tint"
                        : "bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text border-kalvium-border dark:border-kalvium-dark-border hover:border-kalvium-coral"
                    }`}
                  >
                    {saving ? (
                      <>
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0" />
                        <span>Saving…</span>
                      </>
                    ) : isSaved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 fill-kalvium-coral text-kalvium-coral" />
                        <span>Saved to My Schedule</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Save to My Schedule</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* In-drawer Clash Warning Dialog */}
      {clashData && (
        <ClashWarningModal
          isOpen={clashModalOpen}
          onClose={() => setClashModalOpen(false)}
          onConfirmSave={() => executeToggle(true)}
          conflictingEvent={clashData.conflictingEvent}
          currentEvent={{
            title: currentEvent.title,
            startTime: currentEvent.startTime,
            endTime: currentEvent.endTime,
            venue: currentEvent.venue,
            date: currentEvent.date,
          }}
          overlapStr={clashData.overlap?.formatted || "Direct Overlap"}
        />
      )}

      {/* Attendee Roster Modal */}
      <EventAttendeesModal
        isOpen={attendeesModalOpen}
        onClose={() => setAttendeesModalOpen(false)}
        eventId={currentEvent.id}
        eventTitle={currentEvent.title}
        eventDate={currentEvent.date}
        eventVenue={currentEvent.venue}
      />

      {/* Organizer Request Deletion Modal */}
      <RequestDeleteModal
        isOpen={requestDeleteModalOpen}
        onClose={() => setRequestDeleteModalOpen(false)}
        eventId={currentEvent.id}
        eventTitle={currentEvent.title}
        eventDate={currentEvent.date}
        eventVenue={currentEvent.venue}
        onSuccess={() => {
          onClose();
          router.refresh();
        }}
      />

      {/* Edit / Modify Event Modal */}
      <EditEventModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        event={currentEvent}
        userRole={user?.role}
        onSuccess={(updated) => {
          if (updated) {
            setCurrentEvent(updated);
          } else {
            setCurrentEvent((prev: any) => ({
              ...prev,
              modificationRequested: true,
            }));
          }
          fetchEnrollmentStatus(currentEvent.id);
        }}
      />

      {/* Upload Certificate & Achievements Modal (Part 2) */}
      <UploadCertificateModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        eventId={currentEvent.id}
        eventTitle={currentEvent.title}
        eventDate={currentEvent.date}
        eventVenue={currentEvent.venue}
        onSuccess={() => {
          setRefreshHallOfFame((prev) => prev + 1);
          fetchEnrollmentStatus(currentEvent.id);
          fetchUserParticipation(currentEvent.id);
        }}
      />
    </>
  );
}
