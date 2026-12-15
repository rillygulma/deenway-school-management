import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import Complaint from "@/models/Complaint";
import Student from "@/models/Student";

export const runtime = "nodejs";

const createSchema = z.object({
  subject: z.string().trim().min(4).max(150),
  category: z.enum([
    "Academic",
    "Fees & Payments",
    "Staff",
    "Facilities",
    "Safety",
    "Transportation",
    "Other",
  ]),
  description: z.string().trim().min(10).max(5000),
  priority: z.enum(["Low", "Normal", "High", "Urgent"]).default("Normal"),
});

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

type ComplaintActor = {
  id: string;
  role: string;
  name?: string | null;
  email?: string | null;
};

async function getComplaintActor(
  request: NextRequest
): Promise<ComplaintActor | null> {
  const auth = (
    request as NextRequest & {
      auth?: { user?: Record<string, unknown> };
    }
  ).auth;

  const user = auth?.user;

  if (
    !user ||
    typeof user.id !== "string" ||
    typeof user.role !== "string"
  ) {
    return null;
  }

  return {
    id: user.id,
    role: user.role,
    name: typeof user.name === "string" ? user.name : null,
    email: typeof user.email === "string" ? user.email : null,
  };
}

function getStudentName(student: Record<string, unknown>): string {
  const fullName = String(student.fullName ?? "").trim();

  if (fullName) return fullName;

  return [
    student.firstName,
    student.middleName,
    student.lastName,
  ]
    .map((value) => String(value ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  try {
    const actor = await getComplaintActor(request);

    if (!actor) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 }
      );
    }

    if (actor.role.toLowerCase() !== "student") {
      return NextResponse.json(
        { message: "Only students can view complaints." },
        { status: 403 }
      );
    }

    if (!mongoose.isValidObjectId(actor.id)) {
      return NextResponse.json(
        { message: "Invalid authenticated student account." },
        { status: 400 }
      );
    }

    await connectDB();

    const student = await Student.findById(actor.id).lean();

    if (!student) {
      return NextResponse.json(
        { message: "Student record was not found." },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const requestedPage = Number(searchParams.get("page") ?? 1);
    const requestedLimit = Number(searchParams.get("limit") ?? 50);

    const page =
      Number.isInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(100, requestedLimit)
        : 50;

    // Students can only access their own complaints.
    const filter: Record<string, unknown> = {
      student: new mongoose.Types.ObjectId(actor.id),
    };

    const allowedStatuses = [
      "Submitted",
      "Under Review",
      "In Progress",
      "Resolved",
      "Closed",
    ];

    if (status && allowedStatuses.includes(status)) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = escapeRegex(search);

      filter.$or = [
        { complaintNo: { $regex: escapedSearch, $options: "i" } },
        { subject: { $regex: escapedSearch, $options: "i" } },
        { studentName: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Complaint.countDocuments(filter),
    ]);

    return NextResponse.json({
      complaints,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/complaints:", error);

    return NextResponse.json(
      {
        message: "Failed to load complaints.",
        detail: errorMessage(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await getComplaintActor(request);

    if (!actor) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 }
      );
    }

    if (actor.role.toLowerCase() !== "student") {
      return NextResponse.json(
        { message: "Only students can submit complaints." },
        { status: 403 }
      );
    }

    if (!mongoose.isValidObjectId(actor.id)) {
      return NextResponse.json(
        { message: "Invalid authenticated student account." },
        { status: 400 }
      );
    }

    const body: unknown = await request.json();
    const parsed = createSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Please check the submitted fields.",
          errors: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    await connectDB();

    const student = await Student.findById(actor.id).lean();

    if (!student) {
      return NextResponse.json(
        { message: "Student record was not found." },
        { status: 404 }
      );
    }

    const studentRecord = student as unknown as Record<string, unknown>;
    const studentName = getStudentName(studentRecord);

    const complaint = await Complaint.create({
      student: new mongoose.Types.ObjectId(actor.id),
      studentName,
      subject: parsed.data.subject,
      category: parsed.data.category,
      description: parsed.data.description,
      priority: parsed.data.priority,
    });

    return NextResponse.json(
      {
        message: "Complaint submitted successfully.",
        complaint,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/complaints:", error);

    return NextResponse.json(
      {
        message: "Failed to submit complaint.",
        detail: errorMessage(error),
      },
      { status: 500 }
    );
  }
}
