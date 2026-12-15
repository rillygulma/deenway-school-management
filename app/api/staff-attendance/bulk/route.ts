
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/mongodb";
import Teacher from "@/models/Teacher";
import StaffAttendance from "@/models/StaffAttendance";

export const runtime = "nodejs";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(
    z.object({
      staffId: z.string().regex(/^[a-f\d]{24}$/i),
      status: z.enum(["Present", "Absent", "Late", "On Leave"]),
      checkInTime: z.string().optional().default(""),
      checkOutTime: z.string().optional().default(""),
      remarks: z.string().max(500).optional().default(""),
    }),
  ).min(1).max(500),
});

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const result = schema.safeParse(await request.json());

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid request", errors: result.error.flatten() },
        { status: 400 },
      );
    }

    const { date: dateString, records } = result.data;

    const date = new Date(`${dateString}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dateString
    ) {
      return NextResponse.json(
        { message: "Invalid calendar date" },
        { status: 400 },
      );
    }

    const ids = records.map((record) => record.staffId);

    if (new Set(ids).size !== ids.length) {
      return NextResponse.json(
        { message: "Duplicate staff members in request" },
        { status: 400 },
      );
    }

    const existingStaff = await Teacher.find({
      _id: {
        $in: ids.map((id) => new mongoose.Types.ObjectId(id)),
      },
    }).select("_id").lean();

    if (existingStaff.length !== ids.length) {
      return NextResponse.json(
        { message: "One or more staff records were not found" },
        { status: 400 },
      );
    }

    await StaffAttendance.bulkWrite(
      records.map((record) => ({
        updateOne: {
          filter: {
            staff: new mongoose.Types.ObjectId(record.staffId),
            date,
          },
          update: {
            $set: {
              status: record.status,
              checkInTime: record.checkInTime,
              checkOutTime: record.checkOutTime,
              remarks: record.remarks,
            },
          },
          upsert: true,
        },
      })),
      { ordered: true },
    );

    return NextResponse.json({
      message: "Staff attendance saved successfully",
      saved: records.length,
      date: dateString,
    });
  } catch (error) {
    console.error("Staff attendance save error:", error);

    return NextResponse.json(
      { message: "Unable to save staff attendance" },
      { status: 500 },
    );
  }
}
