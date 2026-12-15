
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/mongodb";
import Student from "@/models/Student";
import SchoolClass from "@/models/Class";
import StudentAttendance from "@/models/StudentAttendance";

export const runtime = "nodejs";

const attendanceSchema = z.object({
  studentId: z.string().regex(/^[a-f\d]{24}$/i),
  status: z.enum(["Present", "Absent", "Late", "Excused"]),
  checkInTime: z.string().optional().default(""),
  remarks: z.string().max(500).optional().default(""),
});

const bulkSchema = z.object({
  classId: z.string().regex(/^[a-f\d]{24}$/i),
  academicSession: z.string().min(1),
  date: z.string().min(10),
  records: z.array(attendanceSchema).min(1).max(500),
});

function dateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const parsed = bulkSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid attendance payload",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { classId, academicSession, date: rawDate, records } =
      parsed.data;

    const date = dateOnly(rawDate);

    if (!date) {
      return NextResponse.json(
        { message: "Date must use YYYY-MM-DD format" },
        { status: 400 },
      );
    }

    const studentIds = records.map((record) => record.studentId);

    if (new Set(studentIds).size !== studentIds.length) {
      return NextResponse.json(
        { message: "A student appears more than once in this submission" },
        { status: 400 },
      );
    }

    const schoolClass = await SchoolClass.findById(classId).lean();

    if (!schoolClass) {
      return NextResponse.json(
        { message: "Class not found" },
        { status: 404 },
      );
    }

    if (schoolClass.academicSession !== academicSession) {
      return NextResponse.json(
        { message: "Class does not belong to the selected academic session" },
        { status: 400 },
      );
    }

    const students = await Student.find({
      _id: { $in: studentIds.map((id) => new mongoose.Types.ObjectId(id)) },
      className: schoolClass.name,
      academicSession,
      status: "Active",
    })
      .select("_id")
      .lean();

    if (students.length !== studentIds.length) {
      return NextResponse.json(
        {
          message:
            "Some students are inactive, missing, or not enrolled in this class and session",
        },
        { status: 400 },
      );
    }

    const operations = records.map((record) => ({
      updateOne: {
        filter: {
          student: new mongoose.Types.ObjectId(record.studentId),
          classId: new mongoose.Types.ObjectId(classId),
          academicSession,
          date,
        },
        update: {
          $set: {
            status: record.status,
            checkInTime: record.checkInTime,
            remarks: record.remarks,
          },
        },
        upsert: true,
      },
    }));

    await StudentAttendance.bulkWrite(operations, {
      ordered: true,
    });

    return NextResponse.json(
      {
        message: "Student attendance saved successfully",
        saved: records.length,
        date: rawDate,
        classId,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Student attendance bulk save error:", error);

    return NextResponse.json(
      { message: "Unable to save student attendance" },
      { status: 500 },
    );
  }
}
