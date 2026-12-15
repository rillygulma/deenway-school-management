
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Receipt from "@/models/Receipt";

// Register referenced models before using populate.
import "@/models/Student";
import "@/models/Payment";
import "@/models/Student";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const params = new URL(req.url).searchParams;

    const filter: {
      student?: mongoose.Types.ObjectId;
      receiptNumber?: { $regex: string; $options: string };
    } = {};

    const student = params.get("student")?.trim();
    const search = params.get("search")?.trim();

    // Filter receipts by student ID.
    if (student) {
      if (!mongoose.isValidObjectId(student)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid student ID.",
          },
          { status: 400 },
        );
      }

      filter.student = new mongoose.Types.ObjectId(student);
    }

    // Search receipt numbers safely.
    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      filter.receiptNumber = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    // Validate pagination values.
    const requestedPage = Number(params.get("page") ?? 1);
    const requestedLimit = Number(params.get("limit") ?? 20);

    const page =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    const limit =
      Number.isSafeInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(100, requestedLimit)
        : 20;

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Receipt.find(filter)
        .populate("student", "fullName firstName lastName admissionNo className")
        .populate(
          "payment",
          "paymentReference transactionReference status paymentDate amount paymentMethod invoice",
        )
        .populate("issuedBy", "fullName email")
        .sort({ issuedDate: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Receipt.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        success: true,
        data,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET receipts error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load receipts.",
      },
      { status: 500 },
    );
  }
}
