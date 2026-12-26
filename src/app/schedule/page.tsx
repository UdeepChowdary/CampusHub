"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  MapPin,
  AlertTriangle,
  BookmarkX,
  Compass,
  ArrowRight,
  CalendarX2,
  Image as ImageIcon,
} from "lucide-react";
import CampusVerifiedBadge from "@/components/CampusVerifiedBadge";
import { useAuth, getDashboardRoute } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";

export default function MySchedulePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { success } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user && user.role?.toUpperCase() !== "STUDENT") {
      router.replace(getDashboardRoute(user.role));
    }
  }, [user, authLoading, router]);

  const fetchSchedule = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/saved", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } catch (err) {
      console.error("Failed to load schedule:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, [user]);

  const handleUnsave = async (eventId: string) => {
    try {
      const res = await fetch("/api/saved/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      if (res.ok) {
        success("Event removed from your schedule.");
        fetchSchedule();
      }
    } catch (err) {
      console.error("Unsave error:", err);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-8 w-48 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <div className="h-24 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <div className="h-24 rounded-2xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="bg-white dark:bg-kalvium-dark-surface p-8 rounded-3xl border border-kalvium-border dark:border-kalvium-dark-border">
          <div className="w-12 h-12 rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-sans text-xl font-bold text-kalvium-text dark:text-kalvium-dark-text mb-2">
            My schedule
          </h2>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mb-6">
            Sign in with your Kalvium Google account to view saved events and check for time clashes.
          </p>
          <Link
            href="/login?redirect=/schedule"
            className="inline-flex items-center justify-center min-h-[42px] px-6 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const conflictsCount = data?.conflictsCount || 0;
  const groups = data?.groups || { startingSoon: [], today: [], tomorrow: [], upcoming: [], past: [] };
  const totalSaved = data?.count || 0;

  const sections: Array<{ key: string; title: string; items: any[]; muted?: boolean }> = [
    { key: "startingSoon", title: "Starting soon", items: groups.startingSoon || [] },
    { key: "today", title: "Today", items: groups.today || [] },
    { key: "tomorrow", title: "Tomorrow", items: groups.tomorrow || [] },
    { key: "upcoming", title: "Upcoming", items: groups.upcoming || [] },
    { key: "past", title: "Past events", items: groups.past || [], muted: true },
  ].filter((s) => s.items.length > 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-kalvium-border dark:border-kalvium-dark-border">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-kalvium-text dark:text-kalvium-dark-text">
            My schedule
          </h1>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1 tabular-nums">
            {totalSaved} {totalSaved === 1 ? "saved event" : "saved events"} with automatic time-clash checks.
          </p>
        </div>

        <Link
          href="/events"
          className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition active:scale-[0.98] self-start sm:self-auto"
        >
          <Compass size={16} aria-hidden="true" />
          <span>Explore events</span>
        </Link>
      </header>

      {/* Clash Alert */}
      {conflictsCount > 0 && (
        <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border border-l-4 border-l-kalvium-warning flex items-start gap-3.5">
          <AlertTriangle size={18} className="text-kalvium-warning shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-sans text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text">
              {conflictsCount} overlapping {conflictsCount === 1 ? "event" : "events"}
            </h2>
            <p className="text-xs sm:text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-0.5 leading-relaxed">
              Some of your saved events run at the same time. Check the overlap notes below to pick what works best.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border h-28 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : totalSaved === 0 ? (
        <div className="bg-white dark:bg-kalvium-dark-surface py-14 px-6 text-center rounded-2xl max-w-lg mx-auto border border-kalvium-border dark:border-kalvium-dark-border">
          <CalendarX2 className="w-9 h-9 text-kalvium-muted mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-sans text-base font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1.5">
            Your schedule is clear
          </h2>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mb-6 max-w-sm mx-auto leading-relaxed">
            Save events from the feed and they&apos;ll be sorted here with automatic overlap alerts.
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition"
          >
            <span>Browse events</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.key} className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-kalvium-border dark:border-kalvium-dark-border">
                <h2
                  className={`font-sans text-sm font-semibold ${
                    section.muted
                      ? "text-kalvium-muted dark:text-kalvium-dark-muted"
                      : "text-kalvium-text dark:text-kalvium-dark-text"
                  }`}
                >
                  {section.title}
                </h2>
                <span className="text-xs tabular-nums text-kalvium-muted dark:text-kalvium-dark-muted">
                  {section.items.length}
                </span>
              </div>

              <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${section.muted ? "opacity-70" : ""}`}>
                {section.items.map((event: any) => (
                  <ScheduleItemCard key={event.id} event={event} onUnsave={handleUnsave} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ScheduleItemCard({
  event,
  onUnsave,
}: {
  event: any;
  onUnsave: (id: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="p-5 rounded-2xl border bg-white dark:bg-kalvium-dark-surface border-kalvium-border dark:border-kalvium-dark-border flex flex-col justify-between gap-4 group">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-kalvium-coral">{event.category}</span>
            <CampusVerifiedBadge size="sm" />
          </div>

          <button
            type="button"
            onClick={() => onUnsave(event.id)}
            className="inline-flex items-center gap-1 text-xs font-medium text-kalvium-muted hover:text-kalvium-coral px-2.5 py-1 rounded-full hover:bg-kalvium-surface-alt dark:hover:bg-kalvium-dark-surface-alt transition"
            title="Remove from schedule"
            aria-label={`Remove ${event.title} from schedule`}
          >
            <BookmarkX size={13} aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>

        {event.hasClash && event.conflictDetails && (
          <div className="px-3 py-2 rounded-xl bg-kalvium-warning-tint dark:bg-kalvium-dark-warning-tint border border-kalvium-warning-border dark:border-kalvium-dark-border text-xs flex items-center gap-2 text-kalvium-warning">
            <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
            <span className="truncate">
              Overlaps with <strong className="font-semibold">{event.conflictDetails.conflictingEventTitle}</strong> ({event.conflictDetails.overlapStr})
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Link href={`/events/${event.id}`}>
              <h3 className="font-sans text-sm sm:text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text group-hover:text-kalvium-coral transition-colors line-clamp-2 leading-snug">
                {event.title}
              </h3>
            </Link>
            <p className="flex items-center gap-1.5 text-xs text-kalvium-text dark:text-kalvium-dark-text font-medium">
              <Clock size={13} className="text-kalvium-muted shrink-0" aria-hidden="true" />
              <span>{event.startTime} – {event.endTime}</span>
              <span className="text-kalvium-muted font-normal">· {event.countdown}</span>
            </p>
            <p className="flex items-center gap-1.5 text-xs text-kalvium-muted dark:text-kalvium-dark-muted truncate">
              <MapPin size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </p>
          </div>

          <Link href={`/events/${event.id}`} className="shrink-0">
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-kalvium-border dark:border-kalvium-dark-border bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt flex items-center justify-center text-kalvium-muted">
              {event.posterUrl && !imgFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.posterUrl}
                  alt={event.title}
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <ImageIcon className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
          </Link>
        </div>
      </div>

      <div className="pt-3 border-t border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-between text-xs">
        <span className="text-kalvium-muted dark:text-kalvium-dark-muted truncate max-w-[200px]">
          {event.organizerName || event.organizer?.name || "Campus host"}
        </span>
        <Link
          href={`/events/${event.id}`}
          className="inline-flex items-center gap-1 font-semibold text-kalvium-coral hover:underline"
        >
          <span>View</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
