"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import EventCard, { type EventCardData } from "@/components/EventCard";

export default function UpcomingEventsPreview() {
  const prefersReducedMotion = useReducedMotion();
  const [events, setEvents] = useState<EventCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUpcomingEvents() {
      try {
        const res = await fetch("/api/events?dateFilter=UPCOMING&sortBy=soonest&limit=3", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = await res.json();
        if (!controller.signal.aborted) {
          const list = Array.isArray(data?.events) ? (data.events as EventCardData[]) : [];
          setEvents(list);
          setHasError(false);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") {
          return;
        }
        if (!controller.signal.aborted) {
          setEvents([]);
          setHasError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadUpcomingEvents();
    return () => controller.abort();
  }, []);

  const gridClass =
    events.length === 1
      ? "grid grid-cols-1 max-w-md mx-auto gap-6"
      : events.length === 2
      ? "grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-6"
      : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";

  return (
    <section
      aria-labelledby="upcoming-events-heading"
      className="relative px-6 py-16 sm:py-24 sm:px-10 border-b border-kalvium-border dark:border-kalvium-dark-border"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Header */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12"
        >
          <div className="max-w-xl">
            <h2
              id="upcoming-events-heading"
              className="font-display text-display-lg font-bold text-kalvium-text dark:text-kalvium-dark-text tracking-tight leading-[1.08]"
            >
              Coming up on campus
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
              Verified talks, workshops, and club gatherings happening soon.
            </p>
          </div>

          <Link
            href="/events"
            className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto px-5 py-2.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface text-sm font-semibold text-kalvium-text dark:text-kalvium-dark-text hover:border-kalvium-coral hover:text-kalvium-coral transition-colors whitespace-nowrap active:scale-[0.98]"
          >
            <span>Browse all events</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </motion.div>

        {/* Loading Skeleton */}
        {loading && (
          <div
            aria-label="Loading upcoming events"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border overflow-hidden shadow-kalvium"
              >
                <div className="aspect-[16/10] w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                  <div className="h-3.5 w-1/2 rounded-md bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                  <div className="h-3.5 w-2/3 rounded-md bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Upcoming Events */}
        {!loading && !hasError && events.length > 0 && (
          <div className={gridClass}>
            {events.map((event, idx) => (
              <motion.div
                key={event.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.5,
                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="h-full"
              >
                <EventCard event={event} index={idx} />
              </motion.div>
            ))}
          </div>
        )}

        {/* Graceful Empty / Fallback State */}
        {!loading && (hasError || events.length === 0) && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border shadow-kalvium px-6 py-12 sm:px-10 sm:py-16 text-center"
          >
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral border border-kalvium-coral/15">
              <Calendar className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-kalvium-text dark:text-kalvium-dark-text leading-[1.1]">
              Fresh events are on the way
            </h3>
            <p className="mt-2.5 mx-auto max-w-md text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted leading-relaxed">
              Nothing new is on the calendar just yet. Check out past campus highlights or share an upcoming event for your club.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/events"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold transition-colors shadow-xs active:scale-[0.98]"
              >
                <span>See all events</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/register?redirect=%2Fdashboard%2Forganizer&role=ORGANIZER"
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full border border-kalvium-border dark:border-kalvium-dark-border text-kalvium-text dark:text-kalvium-dark-text hover:border-kalvium-coral hover:text-kalvium-coral text-sm font-semibold transition-colors active:scale-[0.98]"
              >
                Post an event
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
