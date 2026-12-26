import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { requireAuth } from "@/lib/auth";
import { invalidateApprovedEventsCache } from "@/lib/events-cache";
import { sanitizePlainText } from "@/lib/sanitize";
import { logSecurityEvent } from "@/lib/audit-logger";

/**
 * POST /api/manager/modifications
 * Allows the Campus Manager to verify (Approve or Reject) an organizer's
 * modification request for an approved event.
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await requireAuth(req, ["CAMPUS_MANAGER"]);
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const { user } = authResult;
    const body = await req.json().catch(() => ({}));

    const { eventId, action, reviewNotes } = body;

    if (!eventId || !action || !["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json(
        { error: "Event ID and a valid action ('APPROVE' or 'REJECT') are required." },
        { status: 400 }
      );
    }

    const eventRef = adminDb.collection("events").doc(eventId);
    const eventDoc = await eventRef.get();

    if (!eventDoc.exists) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const eventData = eventDoc.data() || {};

    if (!eventData.modificationRequested) {
      return NextResponse.json(
        { error: "This event does not have any pending modification request to review." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const cleanNotes = sanitizePlainText(reviewNotes || "", 500);

    if (action === "APPROVE") {
      const proposed = eventData.proposedChanges || {};
      const changesSummary = eventData.changesSummary || [];

      const updatePayload: Record<string, any> = {
        ...proposed,
        isModified: true,
        lastModifiedAt: now,
        lastModifiedBy: {
          userId: user.userId,
          name: user.name || "Campus Manager",
          role: "CAMPUS_MANAGER",
        },
        modificationNote:
          eventData.modificationReason || cleanNotes || "Organizer corrections verified and approved by Campus Manager",
        recentChanges: changesSummary,
        modificationRequested: false,
        proposedChanges: null,
        changesSummary: null,
        modificationReason: null,
        modificationRequestedAt: null,
        modificationRequestedBy: null,
        updatedAt: now,
      };

      await eventRef.update(updatePayload);

      // Audit trail record
      await eventRef.collection("approvalHistory").doc().set({
        managerId: user.userId,
        managerName: user.name || "Campus Manager",
        action: "MODIFICATION_APPROVED",
        notes: cleanNotes || "Approved organizer's modification request.",
        changes: changesSummary,
        timestamp: now,
      });

      invalidateApprovedEventsCache();

      logSecurityEvent({
        action: "EVENT_MODIFICATION_APPROVED",
        actorId: user.userId,
        actorRole: user.role,
        targetId: eventId,
        details: {
          changesCount: changesSummary.length,
          fieldsChanged: changesSummary.map((c: any) => c.field),
          reviewNotes: cleanNotes,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Modifications approved successfully! Corrected details are now live on the student feed.",
        event: {
          id: eventId,
          ...eventData,
          ...updatePayload,
        },
      });
    } else {
      // REJECT action
      const rejectionData = {
        rejectedAt: now,
        rejectedBy: user.name || "Campus Manager",
        reason: cleanNotes || "Proposed modifications were not approved.",
      };

      await eventRef.update({
        modificationRequested: false,
        proposedChanges: null,
        changesSummary: null,
        modificationReason: null,
        modificationRequestedAt: null,
        modificationRequestedBy: null,
        lastModificationRejection: rejectionData,
        updatedAt: now,
      });

      // Audit trail record
      await eventRef.collection("approvalHistory").doc().set({
        managerId: user.userId,
        managerName: user.name || "Campus Manager",
        action: "MODIFICATION_REJECTED",
        notes: cleanNotes || "Declined organizer's modification request.",
        timestamp: now,
      });

      invalidateApprovedEventsCache();

      logSecurityEvent({
        action: "EVENT_MODIFICATION_REJECTED",
        actorId: user.userId,
        actorRole: user.role,
        targetId: eventId,
        details: {
          reviewNotes: cleanNotes,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Modification request declined. Original event details remain unchanged.",
      });
    }
  } catch (error: any) {
    console.error("Manager review modifications error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process modification review." },
      { status: 500 }
    );
  }
}

