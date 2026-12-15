
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";

import Receipt from "@/models/Receipt";

// Register all models referenced by populate().
import "@/models/Student";
import "@/models/Payment";
import "@/models/Invoice";
import "@/models/AcademicSession";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _req: NextRequest,
  { params }: Context,
) {
  try {
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid receipt ID.",
        },
        { status: 400 },
      );
    }

    await connectDB();

    const receipt = await Receipt.findById(id)
      .populate({
        path: "student",
        select:
          "fullName firstName middleName lastName admissionNo className guardianName guardianPhone guardianEmail",
      })
      .populate({
        path: "payment",
        select:
          "paymentReference transactionReference status paymentDate amount paymentMethod invoice academicSession",
        populate: [
          {
            path: "invoice",
            select:
              "invoiceNumber term academicSession totalAmount amountPaid balance class",
            populate: [
              {
                path: "academicSession",
                select: "name session",
              },
              {
                path: "class",
                select: "name section",
              },
            ],
          },
          {
            path: "academicSession",
            select: "name session",
          },
        ],
      })
      .populate({
        path: "issuedBy",
        select: "fullName firstName middleName lastName email",
      })
      .lean();

    if (!receipt) {
      return NextResponse.json(
        {
          success: false,
          message: "Receipt not found.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: receipt,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET receipt details error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load receipt.",
      },
      { status: 500 },
    );
  }
}
