"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Image as ImageIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function HistoryThumbnail({ posterUrl, title }: { posterUrl?: string | null; title: string }) {
  const [failed, setFailed] = useState(false);

  if (!posterUrl || failed) {
    return (
      <div className="w-14 h-14 rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border flex items-center justify-center text-kalvium-muted shrink-0">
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
      className="w-14 h-14 rounded-xl object-cover bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt shrink-0 border border-kalvium-border dark:border-kalvium-dark-border"
    />
  );
}

export default function ManagerAuditHistoryPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState<"ALL" | "APPROVED" | "DECLINED">("ALL");

  useEffect(() => {
    if (!user) return;
    fetchHistory();
  }, [user]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/manager/history");
      if (res.ok) {
        const json = await res.json();
        setHistory(json.history || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== "CAMPUS_MANAGER") {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border">
          <div className="w-12 h-12 rounded-2xl bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-sans font-bold text-kalvium-text dark:text-kalvium-dark-text mb-2">
            Staff access required
          </h2>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mb-6">
            The verification history is only available to campus managers.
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

  const filteredHistory = history.filter((item) => {
    if (filterAction === "ALL") return true;
    return item.action === filterAction;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <Link
        href="/dashboard/manager"
        className="inline-flex items-center gap-2 text-sm font-medium text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-coral mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to manager portal</span>
      </Link>

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-kalvium-text dark:text-kalvium-dark-text">
            Verification history
          </h1>
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted mt-1">
            Past approvals, declines, and review notes logged by campus managers.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt border border-kalvium-border dark:border-kalvium-dark-border p-1 rounded-full self-start sm:self-auto">
          {(["ALL", "APPROVED", "DECLINED"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterAction(status)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                filterAction === status
                  ? "bg-white dark:bg-kalvium-dark-surface text-kalvium-text dark:text-kalvium-dark-text shadow-xs"
                  : "text-kalvium-muted dark:text-kalvium-dark-muted hover:text-kalvium-text dark:hover:text-kalvium-dark-text"
              }`}
            >
              {status === "ALL"
                ? `All (${history.length})`
                : status === "APPROVED"
                ? "Approved"
                : "Declined"}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-5 flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-1/2 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
                <div className="h-3 w-1/3 rounded bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-kalvium-dark-surface border border-kalvium-border dark:border-kalvium-dark-border rounded-2xl">
          <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
            No review records match this filter.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-kalvium-border dark:divide-kalvium-dark-border rounded-2xl border border-kalvium-border dark:border-kalvium-dark-border bg-white dark:bg-kalvium-dark-surface overflow-hidden">
          {filteredHistory.map((entry) => (
            <div key={entry.id} className="p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <HistoryThumbnail posterUrl={entry.event?.posterUrl} title={entry.event?.title || "Event"} />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {entry.action === "APPROVED" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-success-tint dark:bg-kalvium-dark-success-tint text-kalvium-success px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          <span>Approved</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-kalvium-coral-tint dark:bg-kalvium-dark-coral-tint text-kalvium-coral px-2 py-0.5 rounded-md">
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                          <span>Declined</span>
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-kalvium-muted dark:text-kalvium-dark-muted">
                        {entry.event?.category}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-kalvium-text dark:text-kalvium-dark-text truncate">
                      {entry.event?.title}
                    </h3>
                    <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted">
                      {entry.event?.date} · {entry.event?.venue}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 text-xs">
                  <p className="text-kalvium-muted dark:text-kalvium-dark-muted tabular-nums">
                    {new Date(entry.timestamp).toLocaleString()}
                  </p>
                  <p className="font-medium text-kalvium-text dark:text-kalvium-dark-text mt-0.5">
                    {entry.manager?.name}
                  </p>
                </div>
              </div>

              {(entry.reason || entry.notes) && (
                <p className="text-xs text-kalvium-muted dark:text-kalvium-dark-muted pt-2 border-t border-kalvium-border/70 dark:border-kalvium-dark-border/70">
                  {entry.reason ? `${entry.reason} — ` : ""}
                  {entry.notes || ""}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
