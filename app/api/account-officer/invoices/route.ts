import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { randomInt } from "crypto";

import { connectDB } from "@/lib/mongodb";
import ClassModel from "@/models/Class";
import Invoice from "@/models/Invoice";
import Student from "@/models/Student";
import ClassAssignment from "@/models/ClassAssignment";
import AcademicSession from "@/models/AcademicSession";

export const runtime = "nodejs";

const invoiceItemSchema = z.object({
  name: z.string().trim().min(1, "Fee item name is required."),
  description: z.string().trim().optional(),
  amount: z.coerce
    .number()
    .finite()
    .min(0, "Amount cannot be negative."),
});

const schema = z.object({
  student: z
    .string()
    .refine(mongoose.isValidObjectId, "Invalid student ID."),

  academicSession: z
    .string()
    .refine(
      mongoose.isValidObjectId,
      "Invalid academic session ID."
    ),

  class: z
    .string()
    .refine(mongoose.isValidObjectId, "Invalid class ID.")
    .optional(),

  term: z.enum(["First Term", "Second Term", "Third Term"]),

  items: z
    .array(invoiceItemSchema)
    .min(1, "Add at least one fee item."),

  discount: z.coerce
    .number()
    .finite()
    .min(0, "Discount cannot be negative.")
    .default(0),

  dueDate: z.coerce.date().optional(),

  notes: z.string().trim().max(1000).optional(),

  createdBy: z
    .string()
    .optional()
    .refine(
      (value) => !value || mongoose.isValidObjectId(value),
      "Invalid creator ID."
    ),
});

type NormalizedInvoiceItem = {
  name: string;
  description?: string;
  amount: number;
};

function normalizeInvoiceBody(body: unknown): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return body;
  }

  const data = body as Record<string, unknown>;
  const normalized: Record<string, unknown> = { ...data };

  if (
    normalized.class === "" ||
    normalized.class === null ||
    normalized.class === undefined
  ) {
    delete normalized.class;
  }

  if (Array.isArray(data.items)) {
    normalized.items = data.items.map((value): unknown => {
      if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value)
      ) {
        return value;
      }

      const item = value as Record<string, unknown>;

      const description =
        typeof item.description === "string"
          ? item.description.trim()
          : "";

      const suppliedName =
        typeof item.name === "string" ? item.name.trim() : "";

      const name = suppliedName || description;

      const amount =
        item.amount !== undefined &&
        item.amount !== null &&
        item.amount !== ""
          ? Number(item.amount)
          : Number(item.quantity ?? 1) *
            Number(item.unitPrice ?? 0);

      return {
        name,
        description: description || undefined,
        amount,
      } satisfies NormalizedInvoiceItem;
    });
  }

  // Never trust client-supplied financial totals or status.
  delete normalized.subtotal;
  delete normalized.totalAmount;
  delete normalized.amountPaid;
  delete normalized.balance;
  delete normalized.status;
  delete normalized.invoiceNumber;

  return normalized;
}

function invoiceNo(): string {
  return `INV-${new Date().getFullYear()}-${Date.now()
    .toString()
    .slice(-7)}${randomInt(10, 99)}`;
}

/**
 * GET /api/account-officer/invoices
 *
 * Supports filtering, searching, pagination and populated invoice data.
 */
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const params = new URL(req.url).searchParams;
    const filter: Record<string, unknown> = {};

    for (const key of [
      "student",
      "academicSession",
      "class",
    ] as const) {
      const value = params.get(key);

      if (value && mongoose.isValidObjectId(value)) {
        filter[key] = value;
      }
    }

    const status = params.get("status");

    if (
      status &&
      [
        "Unpaid",
        "Partially Paid",
        "Paid",
        "Cancelled",
        "Overdue",
      ].includes(status)
    ) {
      filter.status = status;
    }

    const search = params.get("search")?.trim();

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const regex = new RegExp(escapedSearch, "i");

      const students = await Student.find({
        $or: [
          { fullName: regex },
          { admissionNo: regex },
        ],
      })
        .select("_id")
        .lean();

      filter.$or = [
        { invoiceNumber: regex },
        {
          student: {
            $in: students.map((student) => student._id),
          },
        },
      ];
    }

    const requestedPage = Number(params.get("page") || 1);
    const requestedLimit = Number(params.get("limit") || 20);

    const page =
      Number.isFinite(requestedPage) && requestedPage > 0
        ? Math.floor(requestedPage)
        : 1;

    const limit =
      Number.isFinite(requestedLimit) && requestedLimit > 0
        ? Math.min(100, Math.floor(requestedLimit))
        : 20;

    const [data, total] = await Promise.all([
      Invoice.find(filter)
        .populate({
          path: "student",
          model: Student,
          select: "fullName firstName middleName lastName admissionNo className",
        })
        .populate({
          path: "class",
          model: ClassModel,
          select: "name section academicSession",
        })
        .populate({
          path: "academicSession",
          model: AcademicSession,
          select: "name startDate endDate",
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Invoice.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET invoices error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load invoices.",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/account-officer/invoices
 *
 * Creates an invoice using the student's actual active class assignment.
 */
export async function POST(req: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Request body must contain valid JSON.",
        },
        { status: 400 }
      );
    }

    const parsed = schema.safeParse(normalizeInvoiceBody(body));

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice data.",
          errors: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    await connectDB();

    const input = parsed.data;

    // 1. Find and validate the student.
    const student = await Student.findById(input.student)
      .select("_id status academicSession className")
      .lean();

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "Student not found.",
        },
        { status: 404 }
      );
    }

    if (student.status !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: "Only active students can be invoiced.",
        },
        { status: 400 }
      );
    }

    // 2. Resolve the selected academic session.
    const selectedSession = await AcademicSession.findById(
      input.academicSession
    )
      .select("name")
      .lean();

    if (!selectedSession) {
      return NextResponse.json(
        {
          success: false,
          message: "Academic session not found.",
        },
        { status: 404 }
      );
    }

    if (selectedSession.name !== student.academicSession) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The selected academic session does not match the student's academic session.",
        },
        { status: 400 }
      );
    }

    // 3. Find the student's actual active class assignment.
    const assignment = await ClassAssignment.findOne({
      student: student._id,
      academicSession: student.academicSession,
      status: "Active",
    })
      .select("class academicSession")
      .lean();

    if (!assignment) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This student has no active class assignment for the current academic session. Assign the student to a class first.",
        },
        { status: 400 }
      );
    }

    // 4. Use the real class ObjectId from ClassAssignment.
    const classId = assignment.class;

    // If the form supplied a class, verify that it matches.
    if (input.class && String(classId) !== input.class) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The selected class does not match the student's active class assignment.",
        },
        { status: 400 }
      );
    }

    // 5. Calculate invoice totals on the server.
    const subtotal = input.items.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    if (!Number.isFinite(subtotal)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice item amounts.",
        },
        { status: 400 }
      );
    }

    if (input.discount > subtotal) {
      return NextResponse.json(
        {
          success: false,
          message: "Discount cannot exceed subtotal.",
        },
        { status: 400 }
      );
    }

    const totalAmount = subtotal - input.discount;

    // 6. Create the invoice using the resolved class ObjectId.
    const invoice = await Invoice.create({
      invoiceNumber: invoiceNo(),
      student: student._id,
      academicSession: input.academicSession,
      class: classId,
      term: input.term,
      items: input.items,
      subtotal,
      discount: input.discount,
      totalAmount,
      amountPaid: 0,
      balance: totalAmount,
      status: totalAmount === 0 ? "Paid" : "Unpaid",
      ...(input.dueDate ? { dueDate: input.dueDate } : {}),
      ...(input.notes ? { notes: input.notes } : {}),
      ...(input.createdBy ? { createdBy: input.createdBy } : {}),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Invoice created successfully.",
        data: invoice,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST invoice error:", error);

    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice validation failed.",
          errors: Object.values(error.errors).map(
            (item) => item.message
          ),
        },
        { status: 400 }
      );
    }

    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A duplicate invoice number was generated. Please try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create invoice.",
      },
      { status: 500 }
    );
  }
}
