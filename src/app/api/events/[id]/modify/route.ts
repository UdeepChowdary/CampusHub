import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { requireAuth, sanitizeUrl } from "@/lib/auth";
import { parseTimeToMinutes } from "@/lib/clash";
import { invalidateApprovedEventsCache } from "@/lib/events-cache";
import { sanitizePlainText } from "@/lib/sanitize";
import { logSecurityEvent } from "@/lib/audit-logger";

interface RouteParams {
  params: {
    id: string;
  };
}

interface ChangeItem {
  field: string;
  label: string;
  oldValue: string;
  newValue: string;
}

const TRACKED_FIELDS: Array<{ key: string; label: string; maxLen?: number }> = [
  { key: "title", label: "Title", maxLen: 200 },
  { key: "date", label: "Date", maxLen: 50 },
  { key: "endDate", label: "End Date", maxLen: 50 },
  { key: "isMultiDay", label: "Multi-Day Event", maxLen: 10 },
  { key: "startTime", label: "Start Time", maxLen: 50 },
  { key: "endTime", label: "End Time", maxLen: 50 },
  { key: "venue", label: "Venue", maxLen: 150 },
  { key: "organizerName", label: "Organizer Name", maxLen: 100 },
  { key: "category", label: "Category", maxLen: 50 },
  { key: "summary", label: "Summary", maxLen: 1000 },
  { key: "description", label: "Description", maxLen: 10000 },
  { key: "tags", label: "Tags", maxLen: 200 },
  { key: "registrationUrl", label: "Registration Link", maxLen: 500 },
  { key: "contactInfo", label: "Contact Info", maxLen: 200 },
];

/**
 * POST /api/events/[id]/modify
 * - Campus Manager: Directly edits and publishes changes without re-approval.
 * - Organizer (or Submitter):
 *   - If event is PENDING: Updates the pending draft directly.
 *   - If event is APPROVED: Requests manager approval for the modifications,
 *     storing proposed changes and diffs until approved.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireAuth(req, ["CAMPUS_MANAGER", "ORGANIZER", "STUDENT"]);
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const { user } = authResult;
    const eventId = params.id;

    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
    }

    const eventRef = adminDb.collection("events").doc(eventId);
    const eventDoc = await eventRef.get();

    if (!eventDoc.exists) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const eventData = eventDoc.data() || {};
    const isManager = user.role?.toUpperCase() === "CAMPUS_MANAGER";
    const isOwner = eventData.organizerId === user.userId;
    const isOrganizerRole = user.role?.toUpperCase() === "ORGANIZER";

    // Permission check
    if (!isManager && !isOwner && !isOrganizerRole) {
      return NextResponse.json(
        { error: "Access denied. You do not have permission to modify this event." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));

    // Required fields check if provided
    const date = body.date !== undefined ? String(body.date).trim() : eventData.date;
    const startTime = body.startTime !== undefined ? String(body.startTime).trim() : eventData.startTime;
    const endTime = body.endTime !== undefined ? String(body.endTime).trim() : eventData.endTime;

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (date) {
      if (!dateRegex.test(date)) {
        return NextResponse.json(
          { error: "Invalid date format. Expected YYYY-MM-DD." },
          { status: 400 }
        );
      }
    }

    const endDate = body.endDate !== undefined ? String(body.endDate).trim() : eventData.endDate;
    if (endDate && endDate !== date) {
      if (!dateRegex.test(endDate)) {
        return NextResponse.json(
          { error: "Invalid end date format. Expected YYYY-MM-DD." },
          { status: 400 }
        );
      }
      if (date && endDate < date) {
        return NextResponse.json(
          { error: "End date must be on or after start date for multi-day events." },
          { status: 400 }
        );
      }
    }

    if (startTime && endTime) {
      const startMin = parseTimeToMinutes(startTime);
      const endMin = parseTimeToMinutes(endTime);
      if (isNaN(startMin) || isNaN(endMin)) {
        return NextResponse.json(
          { error: "Invalid time format. Please provide valid start and end times (e.g., 10:00 AM or 14:00)." },
          { status: 400 }
        );
      }
    }

    // Build sanitized updates & diff summary
    const sanitizedUpdates: Record<string, any> = {};
    const changesSummary: ChangeItem[] = [];

    for (const field of TRACKED_FIELDS) {
      if (body[field.key] !== undefined) {
        let cleanVal: string;
        if (field.key === "registrationUrl") {
          cleanVal = sanitizeUrl(body[field.key], "Not specified");
        } else {
          cleanVal = sanitizePlainText(String(body[field.key] ?? ""), field.maxLen);
        }

        const oldVal = String(eventData[field.key] ?? "").trim();
        const newVal = cleanVal.trim();

        sanitizedUpdates[field.key] = cleanVal;

        if (oldVal !== newVal) {
          changesSummary.push({
            field: field.key,
            label: field.label,
            oldValue: oldVal || "None",
            newValue: newVal || "None",
          });
        }
      }
    }

    // Poster URL update if supplied
    if (body.posterUrl !== undefined && typeof body.posterUrl === "string") {
      if (body.posterUrl.length > 8 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Poster image is too large (maximum 6MB). Please upload a smaller image." },
          { status: 413 }
        );
      }
      const cleanPoster = sanitizeUrl(body.posterUrl, eventData.posterUrl);
      if (cleanPoster.startsWith("data:") && cleanPoster.length > 700 * 1024) {
        return NextResponse.json(
          { error: "Image data is too large for database storage. Please use a compressed image under 500KB or host it on an external URL." },
          { status: 413 }
        );
      }
      if (cleanPoster !== eventData.posterUrl) {
        sanitizedUpdates.posterUrl = cleanPoster;
        changesSummary.push({
          field: "posterUrl",
          label: "Poster Image",
          oldValue: "Original Poster",
          newValue: "Updated Poster",
        });
      }
    }

    const reason = sanitizePlainText(body.reason || body.notes || "", 500);

    if (changesSummary.length === 0) {
      return NextResponse.json(
        { error: "No changes detected. Please modify at least one field to save or submit." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    // =========================================================================
    // CASE 1: Campus Manager DIRECT EDIT (Immediate live update, zero re-approval)
    // =========================================================================
    if (isManager) {
      const previousChanges: ChangeItem[] = Array.isArray(eventData.recentChanges)
        ? eventData.recentChanges
        : [];

      // Combine changes into human-readable list, keeping most recent
      const mergedRecentChanges = [...changesSummary];

      const updatePayload: Record<string, any> = {
        ...sanitizedUpdates,
        isModified: true,
        lastModifiedAt: now,
        lastModifiedBy: {
          userId: user.userId,
          name: user.name || "Campus Manager",
          role: "CAMPUS_MANAGER",
        },
        modificationNote: reason || "Corrected directly by Campus Manager",
        recentChanges: mergedRecentChanges,
        modificationRequested: false,
        proposedChanges: null,
        modificationReason: null,
        modificationRequestedAt: null,
        modificationRequestedBy: null,
        updatedAt: now,
      };

      await eventRef.update(updatePayload);

      // Record in approval / audit subcollection
      const historyRef = eventRef.collection("approvalHistory").doc();
      await historyRef.set({
        managerId: user.userId,
        managerName: user.name || "Campus Manager",
        action: "DIRECT_EDIT",
        notes: reason || "Direct inline event correction applied by Campus Manager.",
        changes: changesSummary,
        timestamp: now,
      });

      invalidateApprovedEventsCache();

      logSecurityEvent({
        action: "EVENT_MODIFIED_DIRECTLY",
        actorId: user.userId,
        actorRole: user.role,
        targetId: eventId,
        details: {
          changesCount: changesSummary.length,
          fieldsChanged: changesSummary.map((c) => c.field),
          reason,
        },
      });

      return NextResponse.json({
        success: true,
        directUpdate: true,
        message: "Event details updated directly by Campus Manager. Changes are now live.",
        changesSummary,
        event: {
          id: eventId,
          ...eventData,
          ...updatePayload,
        },
      });
    }

    // =========================================================================
    // CASE 2: Organizer / Submitter Editing a PENDING Draft
    // =========================================================================
    if (eventData.status === "PENDING") {
      const updatePayload: Record<string, any> = {
        ...sanitizedUpdates,
        updatedAt: now,
      };

      await eventRef.update(updatePayload);
      invalidateApprovedEventsCache();

      return NextResponse.json({
        success: true,
        directUpdate: true,
        message: "Pending event draft updated successfully before manager verification.",
        changesSummary,
      });
    }

    // =========================================================================
    // CASE 3: Organizer / Submitter Requesting Modification of an APPROVED Event
    // =========================================================================
    // The live event stays approved and public, but a modification request is flagged
    // for Campus Manager review and verification.
    await eventRef.update({
      modificationRequested: true,
      modificationReason: reason || "Organizer submitted corrected event details",
      modificationRequestedAt: now,
      modificationRequestedBy: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      proposedChanges: sanitizedUpdates,
      changesSummary: changesSummary,
      updatedAt: now,
    });

    invalidateApprovedEventsCache();

    logSecurityEvent({
      action: "EVENT_MODIFICATION_REQUESTED",
      actorId: user.userId,
      actorRole: user.role,
      targetId: eventId,
      details: {
        changesCount: changesSummary.length,
        fieldsChanged: changesSummary.map((c) => c.field),
        reason,
      },
    });

    return NextResponse.json({
      success: true,
      requiresApproval: true,
      message:
        "Modification request submitted to the Campus Manager for review. Your corrections will go live once verified.",
      changesSummary,
    });
  } catch (error: any) {
    console.error("Modify event error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to modify event." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/events/[id]/modify
 * Withdraws or cancels an outstanding modification request (Organizer or Manager).
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireAuth(req, ["CAMPUS_MANAGER", "ORGANIZER", "STUDENT"]);
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const { user } = authResult;
    const eventId = params.id;

    const eventRef = adminDb.collection("events").doc(eventId);
    const eventDoc = await eventRef.get();

    if (!eventDoc.exists) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const eventData = eventDoc.data() || {};
    const isManager = user.role?.toUpperCase() === "CAMPUS_MANAGER";
    const isOwner = eventData.organizerId === user.userId;

    if (!isManager && !isOwner) {
      return NextResponse.json(
        { error: "Access denied. Only the event owner or a Campus Manager can withdraw this request." },
        { status: 403 }
      );
    }

    await eventRef.update({
      modificationRequested: false,
      proposedChanges: null,
      changesSummary: null,
      modificationReason: null,
      modificationRequestedAt: null,
      modificationRequestedBy: null,
      updatedAt: new Date().toISOString(),
    });

    invalidateApprovedEventsCache();

    return NextResponse.json({
      success: true,
      message: "Modification request successfully withdrawn.",
    });
  } catch (error: any) {
    console.error("Cancel modification request error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to cancel modification request." },
      { status: 500 }
    );
  }
}

