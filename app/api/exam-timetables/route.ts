import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/mongodb";
import ExamTimetable from "@/models/ExamTimetable";
import Class from "@/models/Class";
import Subject from "@/models/Subject";

export const runtime = "nodejs";

const examinationSchema = z
  .object({
    academicSessionId: z
      .string()
      .trim()
      .min(1, "Academic session is required."),

    classId: z
      .string()
      .min(1, "Class is required."),

    subjectId: z
      .string()
      .min(1, "Subject is required."),

    date: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "A valid examination date is required.",
      ),

    startTime: z
      .string()
      .regex(
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Invalid start time.",
      ),

    endTime: z
      .string()
      .regex(
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Invalid end time.",
      ),

    venue: z
      .string()
      .trim()
      .min(1, "Venue is required."),

    status: z.enum([
      "Scheduled",
      "Completed",
      "Cancelled",
    ]),
  })
  .refine(
    (data) => data.endTime > data.startTime,
    {
      message: "End time must be later than start time.",
      path: ["endTime"],
    },
  )
  .refine(
    (data) => {
      const parsedDate = new Date(`${data.date}T00:00:00.000Z`);
      return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === data.date
      );
    },
    {
      message: "Invalid examination date.",
      path: ["date"],
    },
  );

type ExaminationInput = z.infer<typeof examinationSchema>;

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
    academicSessionId: exam.academicSessionId,
    classId: String(exam.classId),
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

async function validateReferences(data: ExaminationInput) {
  if (
    !mongoose.isValidObjectId(data.classId) ||
    !mongoose.isValidObjectId(data.subjectId)
  ) {
    return {
      valid: false,
      message: "Invalid class or subject ID.",
    };
  }

  const [classItem, subject] = await Promise.all([
    Class.findById(data.classId).select("_id"),
    Subject.findById(data.subjectId).select("_id"),
  ]);

  if (!classItem) {
    return {
      valid: false,
      message: "Selected class was not found.",
    };
  }

  if (!subject) {
    return {
      valid: false,
      message: "Selected subject was not found.",
    };
  }

  return { valid: true, message: "" };
}

function getExamDate(date: string): Date {
  // Store date-only values at UTC midnight to avoid
  // timezone changes shifting the examination date.
  return new Date(`${date}T00:00:00.000Z`);
}

// GET: Fetch examination schedules.
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const params = request.nextUrl.searchParams;

    const classId = params.get("classId")?.trim();
    const academicSessionId =
      params.get("academicSessionId")?.trim();

    const filter: {
      classId?: string;
      academicSessionId?: string;
    } = {};

    if (classId) {
      if (!mongoose.isValidObjectId(classId)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid class ID.",
          },
          { status: 400 },
        );
      }

      filter.classId = classId;
    }

    if (academicSessionId) {
      filter.academicSessionId = academicSessionId;
    }

    const exams = await ExamTimetable.find(filter)
      .sort({
        date: 1,
        startTime: 1,
      })
      .lean();

    return NextResponse.json({
      success: true,
      count: exams.length,
      data: exams.map((exam) =>
        serializeExamination(exam),
      ),
    });
  } catch (error) {
    console.error("GET EXAMINATIONS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch examination schedules.",
      },
      { status: 500 },
    );
  }
}

// POST: Create an examination schedule.
export async function POST(request: NextRequest) {
  try {
    await connectDB();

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

    const references = await validateReferences(data);

    if (!references.valid) {
      return NextResponse.json(
        {
          success: false,
          message: references.message,
        },
        { status: 404 },
      );
    }

    const date = getExamDate(data.date);

    const duplicate = await ExamTimetable.findOne({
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

    const exam = await ExamTimetable.create({
      classId: data.classId,
      academicSessionId: data.academicSessionId,
      subjectId: data.subjectId,
      date,
      startTime: data.startTime,
      endTime: data.endTime,
      venue: data.venue,
      status: data.status,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Examination scheduled successfully.",
        data: serializeExamination(exam),
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("CREATE EXAMINATION ERROR:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "An examination for this subject is already scheduled for this class on this date.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create examination schedule.",
      },
      { status: 500 },
    );
  }
}