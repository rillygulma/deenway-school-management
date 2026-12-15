import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Payment from "@/models/Payment";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id))
      return NextResponse.json(
        { success: false, message: "Invalid payment ID." },
        { status: 400 },
      );
    await connectDB();
    const payment = await Payment.findById(id)
      .populate(
        "student",
        "fullName firstName lastName admissionNo className guardianName guardianPhone",
      )
      .populate("invoice")
      .populate("receivedBy", "fullName email")
      .lean();
    if (!payment)
      return NextResponse.json(
        { success: false, message: "Payment not found." },
        { status: 404 },
      );
    return NextResponse.json({ success: true, data: payment });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Unable to load payment." },
      { status: 500 },
    );
  }
}
