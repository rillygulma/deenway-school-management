import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { randomInt } from "crypto";
import { connectDB } from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Invoice from "@/models/Invoice";
import Receipt from "@/models/Receipt";

export const runtime = "nodejs";
const methods = ["Cash", "POS", "Bank Transfer", "Online Payment"] as const;
const createSchema = z.object({
  student: z.string().refine(mongoose.isValidObjectId, "Invalid student ID"),
  invoice: z
    .string()
    .optional()
    .refine((v) => !v || mongoose.isValidObjectId(v), "Invalid invoice ID"),
  academicSession: z
    .string()
    .refine(mongoose.isValidObjectId, "Invalid academic session ID"),
  amount: z.coerce.number().positive().finite(),
  paymentMethod: z.enum(methods),
  description: z.string().trim().max(300).optional(),
  transactionReference: z.string().trim().max(120).optional(),
  paymentDate: z.coerce.date().optional(),
  receivedBy: z
    .string()
    .optional()
    .refine((v) => !v || mongoose.isValidObjectId(v), "Invalid receiver ID"),
  notes: z.string().trim().max(1000).optional(),
});
const makeRef = (prefix: string) =>
  `${prefix}-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}${randomInt(100, 999)}`;

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") || 20)),
    );
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status");
    const filter: Record<string, unknown> = {};
    if (
      status &&
      ["Pending", "Successful", "Failed", "Reversed"].includes(status)
    )
      filter.status = status;
    if (search) {
      const regex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );
      const students = await (
        await import("@/models/Student")
      ).default
        .find({ $or: [{ fullName: regex }, { admissionNo: regex }] })
        .select("_id")
        .lean();
      filter.$or = [
        { paymentReference: regex },
        { transactionReference: regex },
        { description: regex },
        { student: { $in: students.map((s) => s._id) } },
      ];
    }
    const [items, total] = await Promise.all([
      Payment.find(filter)
        .populate(
          "student",
          "fullName firstName lastName admissionNo className",
        )
        .populate(
          "invoice",
          "invoiceNumber totalAmount amountPaid balance status",
        )
        .sort({ paymentDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
    ]);
    return NextResponse.json({
      success: true,
      data: items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("GET payments:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load payments." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await mongoose.startSession();
  try {
    const parsed = createSchema.safeParse(await req.json());
    if (!parsed.success)
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment data.",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    const input = parsed.data;
    await connectDB();
    let paymentDoc: InstanceType<typeof Payment> | null = null;
    let receiptDoc: InstanceType<typeof Receipt> | null = null;
    await session.withTransaction(async () => {
      if (input.invoice) {
        const invoice = await Invoice.findById(input.invoice).session(session);
        if (!invoice) throw new Error("INVOICE_NOT_FOUND");
        if (String(invoice.student) !== input.student)
          throw new Error("INVOICE_STUDENT_MISMATCH");
        if (String(invoice.academicSession) !== input.academicSession)
          throw new Error("INVOICE_SESSION_MISMATCH");
        if (["Paid", "Cancelled"].includes(invoice.status))
          throw new Error("INVOICE_NOT_PAYABLE");
        if (input.amount > invoice.balance)
          throw new Error("AMOUNT_EXCEEDS_BALANCE");
        invoice.amountPaid += input.amount;
        invoice.balance = Math.max(0, invoice.totalAmount - invoice.amountPaid);
        invoice.status = invoice.balance === 0 ? "Paid" : "Partially Paid";
        await invoice.save({ session });
      }
      [paymentDoc] = await Payment.create(
        [
          {
            paymentReference: makeRef("PAY"),
            student: input.student,
            invoice: input.invoice || undefined,
            academicSession: input.academicSession,
            amount: input.amount,
            paymentMethod: input.paymentMethod,
            description: input.description,
            transactionReference: input.transactionReference,
            paymentDate: input.paymentDate || new Date(),
            status: "Successful",
            receivedBy: input.receivedBy,
            notes: input.notes,
          },
        ],
        { session },
      );
      [receiptDoc] = await Receipt.create(
        [
          {
            receiptNumber: makeRef("RCT"),
            payment: paymentDoc._id,
            student: input.student,
            amount: input.amount,
            paymentMethod: input.paymentMethod,
            description: input.description,
            issuedDate: new Date(),
            issuedBy: input.receivedBy,
            notes: input.notes,
          },
        ],
        { session },
      );
    });
    return NextResponse.json(
      {
        success: true,
        message: "Payment recorded and receipt issued.",
        data: { payment: paymentDoc, receipt: receiptDoc },
      },
      { status: 201 },
    );
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const known: Record<string, string> = {
      INVOICE_NOT_FOUND: "Invoice not found.",
      INVOICE_STUDENT_MISMATCH:
        "This invoice does not belong to the selected student.",
      INVOICE_SESSION_MISMATCH: "Invoice academic session does not match.",
      INVOICE_NOT_PAYABLE: "This invoice cannot accept payments.",
      AMOUNT_EXCEEDS_BALANCE: "Payment amount exceeds the invoice balance.",
    };
    if (known[code])
      return NextResponse.json(
        { success: false, message: known[code] },
        { status: 400 },
      );
    if (error instanceof mongoose.Error.ValidationError)
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 },
      );
    console.error("POST payment:", error);
    return NextResponse.json(
      { success: false, message: "Unable to record payment." },
      { status: 500 },
    );
  } finally {
    await session.endSession();
  }
}
