import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const authResult = await requireAuth(req, ["CAMPUS_MANAGER"]);
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const eventsRef = adminDb.collection("events");

    // Run count queries & special request queues in parallel
    const [
      pendingCountSnap,
      approvedCountSnap,
      declinedCountSnap,
      totalCountSnap,
      pendingSnapshot,
      deletionRequestsSnap,
      modificationRequestsSnap,
    ] = await Promise.all([
      eventsRef.where("status", "==", "PENDING").count().get(),
      eventsRef.where("status", "==", "APPROVED").count().get(),
      eventsRef.where("status", "==", "DECLINED").count().get(),
      eventsRef.count().get(),
      eventsRef.where("status", "==", "PENDING").get(),
      eventsRef.where("deletionRequested", "==", true).get(),
      eventsRef.where("modificationRequested", "==", true).get(),
    ]);

    const deletionRequests = deletionRequestsSnap.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    }));

    const modificationRequests = modificationRequestsSnap.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    }));

    const stats = {
      pending: pendingCountSnap.data().count || 0,
      approved: approvedCountSnap.data().count || 0,
      declined: declinedCountSnap.data().count || 0,
      total: totalCountSnap.data().count || 0,
      deletionRequests: deletionRequests.length,
      modificationRequests: modificationRequests.length,
    };

    // Sort pending events oldest-first (FIFO review queue)
    const pendingEventsData = pendingSnapshot.docs
      .map((doc: any) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeA - timeB;
      });

    const pendingEvents = await Promise.all(
      pendingEventsData.map(async (event: any) => {
        const analysesSnap = await eventsRef
          .doc(event.id)
          .collection("analyses")
          .orderBy("analyzedAt", "desc")
          .limit(1)
          .get();

        return {
          ...event,
          analyses: analysesSnap.docs.map((a: any) => ({ id: a.id, ...a.data() })),
        };
      })
    );

    return NextResponse.json({
      success: true,
      stats,
      pendingEvents,
      deletionRequests,
      modificationRequests,
    });

  } catch (error) {
    console.error("Manager pending query error:", error);
    return NextResponse.json(
      { error: "Failed to fetch pending verification queue." },
      { status: 500 }
    );
  }
}
