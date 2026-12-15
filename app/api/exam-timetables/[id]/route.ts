import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/mongodb";
import ExamTimetable from "@/models/ExamTimetable";
import Class from "@/models/Class";
import Subject from "@/models/Subject";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const examinationSchema = z
  .object({
    academicSessionId: z.string().trim().min(1),
    classId: z.string().min(1),
    subjectId: z.string().min(1),

    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),

    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/),

    endTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/),

    venue: z.string().trim().min(1),

    status: z.enum([
      "Scheduled",
      "Completed",
      "Cancelled",
    ]),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be later than start time.",
    path: ["endTime"],
  })
  .refine(
    (data) => {
      const date = new Date(`${data.date}T00:00:00.000Z`);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === data.date
      );
    },
    {
      message: "Invalid examination date.",
      path: ["date"],
    },
  );

function serializeExamination(exam: {
  _id: unknown;
  classId: unknown;
  academicSessionId: string;
  subjectId: unknown;
  date: Date;
  startTime: string;
  endTime: string;
  venue: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    _id: String(exam._id),
    classId: String(exam.classId),
    academicSessionId: exam.academicSessionId,
    subjectId: String(exam.subjectId),
    date: exam.date.toISOString(),
    startTime: exam.startTime,
    endTime: exam.endTime,
    venue: exam.venue,
    status: exam.status,
    createdAt: exam.createdAt,
    updatedAt: exam.updatedAt,
  };
}

// PUT: Update an examination schedule.
export async function PUT(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid examination ID.",
        },
        { status: 400 },
      );
    }

    const existing = await ExamTimetable.findById(id);

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          message: "Examination schedule not found.",
        },
        { status: 404 },
      );
    }

    const body: unknown = await request.json();
    const parsed = examinationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please correct the validation errors.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;

    if (
      !mongoose.isValidObjectId(data.classId) ||
      !mongoose.isValidObjectId(data.subjectId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class or subject ID.",
        },
        { status: 400 },
      );
    }

    const [classItem, subject] = await Promise.all([
      Class.findById(data.classId).select("_id"),
      Subject.findById(data.subjectId).select("_id"),
    ]);

    if (!classItem || !subject) {
      return NextResponse.json(
        {
          success: false,
          message: !classItem
            ? "Selected class was not found."
            : "Selected subject was not found.",
        },
        { status: 404 },
      );
    }

    const date = new Date(`${data.date}T00:00:00.000Z`);

    const duplicate = await ExamTimetable.findOne({
      _id: { $ne: id },
      classId: data.classId,
      academicSessionId: data.academicSessionId,
      subjectId: data.subjectId,
      date,
    });

    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message:
            "An examination for this subject is already scheduled for this class on this date.",
        },
        { status: 409 },
      );
    }

    const updated = await ExamTimetable.findByIdAndUpdate(
      id,
      {
        classId: data.classId,
        academicSessionId: data.academicSessionId,
        subjectId: data.subjectId,
        date,
        startTime: data.startTime,
        endTime: data.endTime,
        venue: data.venue,
        status: data.status,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          message: "Unable to update examination schedule.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Examination updated successfully.",
      data: serializeExamination(updated),
    });
  } catch (error: unknown) {
    console.error("UPDATE EXAMINATION ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update examination schedule.",
      },
      { status: 500 },
    );
  }
}

// DELETE: Delete an examination schedule.
export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid examination ID.",
        },
        { status: 400 },
      );
    }

    const deleted = await ExamTimetable.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        {
          success: false,
          message: "Examination schedule not found.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Examination deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE EXAMINATION ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete examination.",
      },
      { status: 500 },
    );
  }
}