import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";

import Receipt from "@/models/Receipt";
import Student from "@/models/Student";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    await connectDB();

    const { id } = await context.params;

    if (
      !id ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid receipt ID.",
        },
        { status: 400 },
      );
    }

    const { searchParams } =
      new URL(request.url);

    const admissionNo =
      searchParams
        .get("admissionNo")
        ?.trim();

    if (!admissionNo) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Student admission number is required.",
        },
        { status: 400 },
      );
    }

    const student =
      await Student.findOne({
        admissionNo,
      })
        .select("_id")
        .lean();

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "Student not found.",
        },
        { status: 404 },
      );
    }

    const receipt =
      await Receipt.findOne({
        _id: id,
        student: student._id,
      })
        .populate(
          "student",
          "fullName firstName middleName lastName admissionNo className academicSession",
        )
        .populate(
          "payment",
          "paymentReference amount paymentMethod paymentDate transactionReference description",
        )
        .populate(
          "issuedBy",
          "fullName email",
        )
        .lean();

    if (!receipt) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Receipt not found.",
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
    console.error(
      "STUDENT RECEIPT API ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to load receipt.",
      },
      { status: 500 },
    );
  }
}