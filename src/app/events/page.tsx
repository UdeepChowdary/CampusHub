"use client";

import React, { useState, useEffect } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import EventCard, { EventCardData } from "@/components/EventCard";
import dynamic from "next/dynamic";
import { useAuth } from "@/context/AuthContext";

const EventDetailDrawer = dynamic(() => import("@/components/EventDetailDrawer"), { ssr: false });

const CATEGORIES = [
  "ALL",
  "Workshop",
  "Hackathon",
  "Cultural",
  "Technical",
  "Sports",
  "Seminar",
  "Competition",
  "Fest",
];

const DATE_FILTERS = [
  { id: "ALL", label: "All dates" },
  { id: "UPCOMING", label: "Upcoming" },
  { id: "TODAY", label: "Today" },
  { id: "TOMORROW", label: "Tomorrow" },
  { id: "THIS_WEEK", label: "This week" },
  { id: "PAST", label: "Past" },
];

export default function EventsExplorePage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedDateFilter, setSelectedDateFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("soonest");
  const [savedEventIds, setSavedEventIds] = useState<Set<string>>(new Set());
  const [selectedEventForDrawer, setSelectedEventForDrawer] = useState<EventCardData | null>(null);

  const fetchSavedState = async () => {
    if (!user || user.role?.toUpperCase() !== "STUDENT") {
      setSavedEventIds(new Set());
      return;
    }
    try {
      const res = await fetch("/api/saved");
      if (res.ok) {
        const data = await res.json();
        setSavedEventIds(new Set<string>((data.events || []).map((e: any) => e.id)));
      }
    } catch {
      // ignore
    }
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (selectedCategory && selectedCategory !== "ALL") params.set("category", selectedCategory);
      if (selectedDateFilter && selectedDateFilter !== "ALL") params.set("dateFilter", selectedDateFilter);
      if (sortBy) params.set("sortBy", sortBy);

      const res = await fetch(`/api/events?${params.toString()}`, {
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } catch (err) {
      console.error("Error fetching events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedState();
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchEvents();
  }, [debouncedSearch, selectedCategory, selectedDateFilter, sortBy]);

  const handleSaveToggle = (eventId: string, isSaved: boolean) => {
    setSavedEventIds((prev) => {
      const updated = new Set(prev);
      if (isSaved) updated.add(eventId);
      else updated.delete(eventId);
      return updated;
    });
    setSelectedEventForDrawer((prev) =>
      prev && prev.id === eventId ? { ...prev, isSaved } : prev
    );
  };

  const hasFilters = Boolean(searchQuery) || selectedCategory !== "ALL" || selectedDateFilter !== "ALL";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-kalvium-text dark:text-kalvium-dark-text">
            Campus events
          </h1>
          <p className="text-sm sm:text-base text-kalvium-muted dark:text-kalvium-dark-muted mt-1.5 max-w-xl">
            Every listing is checked by campus staff before it goes live.
          </p>
        </div>

        <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted tabular-nums shrink-0">
          <span className="font-semibold text-kalvium-text dark:text-kalvium-dark-text">{events.length}</span>{" "}
          {events.length === 1 ? "event" : "events"}
        </p>
      </header>

      {/* Search & Filters */}
      <div className="rounded-2xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 flex items-center gap-2.5 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border rounded-xl px-3.5 py-2.5 focus-within:border-kalvium-coral transition">
            <Search size={16} className="text-kalvium-muted shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events, clubs, or venues..."
              className="w-full bg-transparent text-sm text-kalvium-text dark:text-kalvium-dark-text placeholder:text-kalvium-muted focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 sm:w-auto">
            <SlidersHorizontal size={15} className="text-kalvium-muted shrink-0 hidden sm:block" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort events"
              className="w-full sm:w-auto min-h-[42px] bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border rounded-xl px-3.5 py-2 text-sm font-medium text-kalvium-text dark:text-kalvium-dark-text focus:outline-none focus:border-kalvium-coral transition"
            >
              <option value="soonest">Soonest first</option>
              <option value="latest">Latest date</option>
              <option value="recently_added">Recently added</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {DATE_FILTERS.map((df) => {
              const active = selectedDateFilter === df.id;
              return (
                <button
                  key={df.id}
                  type="button"
                  onClick={() => setSelectedDateFilter(df.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap active:scale-[0.98] ${
                    active
                      ? "bg-kalvium-coral text-white"
                      : "bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
                  }`}
                >
                  {df.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition whitespace-nowrap border active:scale-[0.98] ${
                    active
                      ? "bg-kalvium-text dark:bg-kalvium-dark-text text-white dark:text-kalvium-dark-bg border-transparent font-semibold"
                      : "bg-transparent text-kalvium-muted dark:text-kalvium-dark-muted border-kalvium-border dark:border-kalvium-dark-border hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
                  }`}
                >
                  {cat === "ALL" ? "All categories" : cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border overflow-hidden animate-pulse"
            >
              <div className="aspect-[16/10] w-full bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt rounded-md" />
                <div className="h-3.5 w-1/2 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt rounded-md" />
                <div className="h-3.5 w-2/3 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white dark:bg-kalvium-dark-surface py-14 px-6 text-center rounded-2xl max-w-lg mx-auto border border-kalvium-border dark:border-kalvium-dark-border">
          <h2 className="font-sans text-base font-bold text-kalvium-text dark:text-kalvium-dark-text mb-1.5">
            No matching events
          </h2>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mb-5">
            {hasFilters
              ? "Try clearing your search or switching the date and category filters."
              : "Fresh campus events will show up here as soon as they are approved."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("ALL");
                setSelectedDateFilter("ALL");
              }}
              className="min-h-[42px] rounded-full bg-kalvium-coral hover:bg-kalvium-coral-hover text-white text-sm font-semibold px-5 py-2 transition active:scale-[0.98]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event, idx) => (
            <EventCard
              key={event.id}
              index={idx}
              event={{
                ...event,
                isSaved: savedEventIds.has(event.id),
              }}
              onSaveToggle={handleSaveToggle}
              onSelectEvent={(ev) =>
                setSelectedEventForDrawer({
                  ...ev,
                  isSaved: savedEventIds.has(ev.id),
                })
              }
            />
          ))}
        </div>
      )}

      <EventDetailDrawer
        event={selectedEventForDrawer}
        isOpen={Boolean(selectedEventForDrawer)}
        onClose={() => setSelectedEventForDrawer(null)}
        onSaveToggle={handleSaveToggle}
      />
    </div>
  );
}
