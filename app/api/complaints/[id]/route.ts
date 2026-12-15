import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import Complaint from "@/models/Complaint";
import { getComplaintActor, isAdminRole } from "@/lib/complaint-auth-adapter";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  status: z.enum(["Submitted", "Under Review", "In Progress", "Resolved", "Closed"]).optional(),
  priority: z.enum(["Low", "Normal", "High", "Urgent"]).optional(),
  adminResponse: z.string().trim().max(5000).optional(),
}).refine((data) => data.status !== undefined || data.priority !== undefined || data.adminResponse !== undefined, {
  message: "Provide at least one field to update.",
});

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const actor = await getComplaintActor(request);
    if (!actor) return NextResponse.json({ message: "Authentication required." }, { status: 401 });
    if (!isAdminRole(actor.role)) return NextResponse.json({ message: "Administrator access required." }, { status: 403 });

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ message: "Invalid complaint ID." }, { status: 400 });

    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ message: "Invalid update.", errors: parsed.error.flatten() }, { status: 400 });

    await connectDB();
    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.adminResponse !== undefined) {
      update.respondedBy = new mongoose.Types.ObjectId(actor.id);
      update.respondedAt = new Date();
    }
    if (parsed.data.status === "Resolved" || parsed.data.status === "Closed") update.resolvedAt = new Date();
    if (parsed.data.status && !["Resolved", "Closed"].includes(parsed.data.status)) update.resolvedAt = null;

    const complaint = await Complaint.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });
    if (!complaint) return NextResponse.json({ message: "Complaint not found." }, { status: 404 });

    return NextResponse.json({ message: "Complaint updated successfully.", complaint });
  } catch (error) {
    console.error("PATCH /api/complaints/[id]:", error);
    return NextResponse.json({ message: "Failed to update complaint." }, { status: 500 });
  }
}
