"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Edit3,
  Calendar,
  Clock,
  MapPin,
  Tag,
  AlertTriangle,
  CheckCircle2,
  Send,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Info,
  Upload,
  Image as ImageIcon,
  RotateCcw,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { compressImageFile } from "@/lib/image-compression";

const CATEGORIES = [
  "Workshop",
  "Hackathon",
  "Cultural",
  "Technical",
  "Sports",
  "Seminar",
  "Competition",
  "Fest",
  "Club",
];

interface EditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: any;
  onSuccess: (updatedEvent?: any) => void;
  userRole?: string;
}

export default function EditEventModal({
  isOpen,
  onClose,
  event,
  onSuccess,
  userRole,
}: EditEventModalProps) {
  const { success, error: toastError, warning } = useToast();
  const isManager = userRole?.toUpperCase() === "CAMPUS_MANAGER";
  const isApproved = event?.status === "APPROVED";

  const [formData, setFormData] = useState({
    title: "",
    date: "",
    endDate: "",
    isMultiDay: false,
    startTime: "",
    endTime: "",
    venue: "",
    organizerName: "",
    category: "Workshop",
    summary: "",
    description: "",
    tags: "",
    registrationUrl: "",
    contactInfo: "",
    reason: "",
    posterUrl: "",
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title || "",
        date: event.date || "",
        endDate: event.endDate || event.date || "",
        isMultiDay: Boolean(event.isMultiDay || (event.endDate && event.endDate !== event.date)),
        startTime: event.startTime || "",
        endTime: event.endTime || "",
        venue: event.venue || "",
        organizerName: event.organizerName || event.organizer?.name || "",
        category: event.category || "Workshop",
        summary: event.summary || "",
        description: event.description || "",
        tags: Array.isArray(event.tags) ? event.tags.join(", ") : event.tags || "",
        registrationUrl:
          event.registrationUrl && event.registrationUrl !== "Not specified"
            ? event.registrationUrl
            : "",
        contactInfo:
          event.contactInfo && event.contactInfo !== "Not specified"
            ? event.contactInfo
            : "",
        reason: "",
        posterUrl: event.posterUrl || "",
      });
    }
  }, [event]);

  const [compressingPoster, setCompressingPoster] = useState(false);

  const handlePosterFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toastError("Poster file size must be under 15MB.");
      return;
    }
    setCompressingPoster(true);
    try {
      // Compress client-side so image fits safely within Firestore 1MB document property limit (<500KB)
      const compressedDataUrl = await compressImageFile(file, 1200, 0.82);
      setFormData((prev) => ({ ...prev, posterUrl: compressedDataUrl }));
    } catch (err: any) {
      toastError(err?.message || "Failed to process image file.");
    } finally {
      setCompressingPoster(false);
    }
  };

  const handleRevertPoster = () => {
    setFormData((prev) => ({ ...prev, posterUrl: event.posterUrl || "" }));
  };

  const posterChanged = Boolean(formData.posterUrl && formData.posterUrl !== event.posterUrl);

  if (!isOpen || !event) return null;

  // Track which fields have actually changed
  const getChangedFields = () => {
    const changes: Array<{ label: string; oldVal: string; newVal: string }> = [];

    const checkField = (key: keyof typeof formData, label: string, eventVal: any) => {
      const current = String(formData[key] ?? "").trim();
      const original = String(eventVal ?? "").trim();
      if (key !== "reason" && current !== original) {
        changes.push({
          label,
          oldVal: original || "None",
          newVal: current || "None",
        });
      }
    };

    checkField("title", "Title", event.title);
    checkField("date", "Date", event.date);
    if (formData.isMultiDay || event.isMultiDay) {
      checkField("endDate", "End Date", event.endDate);
    }
    checkField("startTime", "Start Time", event.startTime);
    checkField("endTime", "End Time", event.endTime);
    checkField("venue", "Venue", event.venue);
    checkField("organizerName", "Organizer", event.organizerName || event.organizer?.name);
    checkField("category", "Category", event.category);
    checkField("summary", "Summary", event.summary);
    checkField("description", "Description", event.description);
    checkField("tags", "Tags", Array.isArray(event.tags) ? event.tags.join(", ") : event.tags);
    checkField("registrationUrl", "Registration URL", event.registrationUrl === "Not specified" ? "" : event.registrationUrl);
    checkField("contactInfo", "Contact Info", event.contactInfo === "Not specified" ? "" : event.contactInfo);

    if (formData.posterUrl && formData.posterUrl !== event.posterUrl) {
      changes.push({
        label: "Poster Image",
        oldVal: "Current Poster",
        newVal: "New Uploaded Poster",
      });
    }

    return changes;
  };

  const changes = getChangedFields();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (changes.length === 0) {
      warning("No changes detected. Please modify at least one field.");
      return;
    }

    if (!formData.title || !formData.date || !formData.startTime || !formData.endTime || !formData.venue) {
      toastError("Title, Date, Start Time, End Time, and Venue are mandatory.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/events/${event.id}/modify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        if (data.directUpdate) {
          success(data.message || "Event updated directly!");
        } else {
          success("✓ Modification request submitted to Campus Manager for approval!");
        }
        onSuccess(data.event);
        onClose();
      } else {
        toastError(data.error || "Failed to submit modifications.");
      }
    } catch {
      toastError("Network error while submitting modifications.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div
        className="w-full max-w-2xl my-6 rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border shadow-soft-xl overflow-hidden animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-kalvium-border dark:border-kalvium-dark-border bg-kalvium-surface-alt/40 dark:bg-kalvium-dark-surface-alt/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-kalvium-coral/10 text-kalvium-coral border border-kalvium-coral/20 shrink-0">
              <Edit3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-display font-bold text-kalvium-text dark:text-kalvium-dark-text truncate">
                  Edit Event Details
                </h2>
                {isManager ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-kalvium-coral text-white shadow-xs">
                    Manager Direct Edit
                  </span>
                ) : isApproved ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    Approval Required
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted border border-kalvium-border">
                    Pending Draft
                  </span>
                )}
              </div>
              <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted truncate">
                {event.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-kalvium-surface-alt text-kalvium-muted hover:text-kalvium-text transition shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Informative Guidance Banner */}
        <div className="px-6 pt-4 pb-0">
          {isManager ? (
            <div className="p-3.5 rounded-2xl bg-kalvium-coral/5 border border-kalvium-coral/20 flex items-start gap-2.5 text-xs text-kalvium-text dark:text-kalvium-dark-text">
              <ShieldCheck className="w-4 h-4 text-kalvium-coral shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-kalvium-coral">Campus Manager Mode:</span> Any corrections you make here will be saved and published directly to the live student feed. Students will see an &quot;Updated Details&quot; notification highlighting what changed.
              </div>
            </div>
          ) : isApproved ? (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Manager Approval Pipeline:</span> Because this event is already approved, your modifications will be submitted to the Campus Manager. The public feed will keep the current details until the manager reviews and approves the correction.
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border text-xs text-kalvium-muted flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Editing this pending proposal updates the draft before the Campus Manager reviews it.</span>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Poster Image Replacement */}
          <div className="p-3.5 rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-kalvium-surface-alt/40 dark:bg-kalvium-dark-surface-alt/40 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-kalvium-coral" />
                <span>Event Poster Graphic</span>
              </label>
              {posterChanged && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>New Poster Selected</span>
                </span>
              )}
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 border border-kalvium-border dark:border-kalvium-dark-border shrink-0 relative shadow-2xs">
                <img
                  src={formData.posterUrl || event.posterUrl || "/images/placeholder.svg"}
                  alt="Poster preview"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <p className="text-[11px] text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
                  Have a revised poster with corrected dates, venue, or details? Upload the replacement graphic here. Supports PNG, JPG, or WebP up to 6MB.
                </p>

                <div className="flex items-center gap-2 flex-wrap">
                  <label className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 shadow-soft-xs ${
                    compressingPoster
                      ? "bg-kalvium-coral/70 text-white cursor-wait"
                      : "bg-kalvium-coral text-white hover:bg-kalvium-coral-hover cursor-pointer"
                  }`}>
                    {compressingPoster ? (
                      <>
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin shrink-0" />
                        <span>Optimizing image...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload New Poster</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={compressingPoster}
                      onChange={handlePosterFile}
                      className="hidden"
                    />
                  </label>

                  {posterChanged && (
                    <button
                      type="button"
                      onClick={handleRevertPoster}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border text-kalvium-muted hover:text-kalvium-coral transition active:scale-95"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Revert to Original</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
              Event Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral focus:ring-1 focus:ring-kalvium-coral/30"
              placeholder="e.g. Annual Campus Hackathon 2026"
            />
          </div>

          {/* Multi-Day Event Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-kalvium-surface-alt/70 dark:bg-kalvium-dark-surface-alt/50 border border-kalvium-border dark:border-kalvium-dark-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-kalvium-coral/10 text-kalvium-coral">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text block">
                  Multi-Day Event
                </span>
                <span className="text-[11px] text-kalvium-muted block">
                  Spans across multiple consecutive days (e.g. fest, hackathon, workshop)
                </span>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isMultiDay}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setFormData({
                    ...formData,
                    isMultiDay: checked,
                    endDate: checked ? (formData.endDate || formData.date) : "",
                  });
                }}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-kalvium-border dark:bg-kalvium-dark-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-kalvium-coral"></div>
            </label>
          </div>

          {/* Date & Time Grid */}
          {formData.isMultiDay ? (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-kalvium-coral" />
                  <span>Start Date *</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-kalvium-coral" />
                  <span>End Date *</span>
                </label>
                <input
                  type="date"
                  required
                  min={formData.date}
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-kalvium-muted" />
                  <span>Daily Start *</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                  placeholder="10:00 AM"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-kalvium-muted" />
                  <span>Daily End *</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                  placeholder="01:00 PM"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-kalvium-coral" />
                  <span>Date (YYYY-MM-DD) *</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-kalvium-muted" />
                  <span>Start Time *</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                  placeholder="10:00 AM"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-kalvium-muted" />
                  <span>End Time *</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                  placeholder="01:00 PM"
                />
              </div>
            </div>
          )}

          {/* Venue & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-kalvium-coral" />
                <span>Venue *</span>
              </label>
              <input
                type="text"
                required
                value={formData.venue}
                onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                placeholder="e.g. Innovation Lab 304 or Audi 1"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-kalvium-muted" />
                <span>Category *</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Organizer Name & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
                Organizer / Host Name
              </label>
              <input
                type="text"
                value={formData.organizerName}
                onChange={(e) => setFormData({ ...formData, organizerName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
                Contact Email / Info
              </label>
              <input
                type="text"
                value={formData.contactInfo}
                onChange={(e) => setFormData({ ...formData, contactInfo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                placeholder="organizer@kalvium.community"
              />
            </div>
          </div>

          {/* Registration Link & Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
                Registration URL (Optional)
              </label>
              <input
                type="url"
                value={formData.registrationUrl}
                onChange={(e) => setFormData({ ...formData, registrationUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
                Tags (Comma-separated)
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
                placeholder="AI, Web3, Design"
              />
            </div>
          </div>

          {/* Short Summary */}
          <div>
            <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
              Short Summary
            </label>
            <input
              type="text"
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
              placeholder="1-2 sentence overview for cards"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
              Detailed Description
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
              placeholder="Full event details, agenda, requirements..."
            />
          </div>

          {/* Modification Reason / Notes */}
          <div className="pt-2 border-t border-kalvium-border dark:border-kalvium-dark-border">
            <label className="block text-xs font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1">
              Reason for Modification / What Mistake Was Corrected *
            </label>
            <textarea
              rows={2}
              required={isApproved}
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-kalvium-border dark:border-kalvium-dark-border bg-kalvium-surface-alt/50 dark:bg-kalvium-dark-surface-alt/50 text-kalvium-text dark:text-kalvium-dark-text text-xs focus:outline-none focus:border-kalvium-coral"
              placeholder="e.g. Corrected venue from Audi 1 to Innovation Lab 304 due to conflicting club meeting, and updated start time to 10:30 AM."
            />
            <p className="text-[11px] text-kalvium-muted mt-1">
              This note will be logged in the event revision history and shown to students so they recognize what changed.
            </p>
          </div>

          {/* Real-time Diff Box */}
          {changes.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-2">
              <div className="flex items-center justify-between font-bold text-amber-800 dark:text-amber-300">
                <span>{changes.length} Field{changes.length === 1 ? "" : "s"} Modified:</span>
                <span className="text-[11px] font-normal">Pending submission</span>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {changes.map((c, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px] bg-white/70 dark:bg-kalvium-dark-surface/70 p-2 rounded-xl border border-amber-500/20">
                    <span className="font-bold text-kalvium-text dark:text-kalvium-dark-text shrink-0">{c.label}:</span>
                    <span className="line-through text-kalvium-muted truncate max-w-[150px]">{c.oldVal}</span>
                    <ArrowRight className="w-3 h-3 text-kalvium-coral shrink-0 mt-0.5" />
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 truncate">{c.newVal}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-kalvium-border dark:border-kalvium-dark-border">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-full border border-kalvium-border dark:border-kalvium-dark-border text-xs font-semibold text-kalvium-muted hover:text-kalvium-text transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || compressingPoster || changes.length === 0}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition flex items-center gap-2 shadow-xs active:scale-95 ${
                changes.length === 0
                  ? "bg-kalvium-surface-alt text-kalvium-muted cursor-not-allowed border border-kalvium-border"
                  : "bg-kalvium-coral hover:bg-kalvium-coral-hover text-white shadow-soft-sm"
              }`}
            >
              {loading ? (
                <span>Saving...</span>
              ) : isManager ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Direct Save &amp; Publish Changes</span>
                </>
              ) : isApproved ? (
                <>
                  <Send className="w-4 h-4" />
                  <span>Request Manager Approval</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Draft Updates</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

