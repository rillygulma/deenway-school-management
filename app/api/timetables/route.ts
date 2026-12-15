import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/mongodb";
import Timetable from "@/models/Timetable";
import Class from "@/models/Class";
import Subject from "@/models/Subject";
import Teacher from "@/models/Teacher";

export const runtime = "nodejs";

const entrySchema = z.object({
  day: z.enum([
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ]),
  period: z.coerce.number().int().min(1),
  subjectId: z.string().min(1),
  teacherId: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  venue: z.string().trim().optional().default(""),
});

const timetableSchema = z.object({
  classId: z.string().min(1),
  academicSessionId: z
    .string()
    .regex(/^\d{4}\/\d{4}$/, "Invalid academic session."),
  entries: z.array(entrySchema).min(1, "Add at least one timetable period."),
});

function getReferenceId(value: unknown): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "_id" in value
  ) {
    return String(
      (value as { _id: unknown })._id,
    );
  }

  return String(value ?? "");
}

function serializeTimetable(
  timetable: {
    _id: unknown;
    class: unknown;
    academicSession: string;
    entries: Array<{
      _id?: unknown;
      day: string;
      period: number;
      subject: unknown;
      teacher: unknown;
      startTime: string;
      endTime: string;
      venue?: string;
    }>;
  },
) {
  return {
    _id: String(timetable._id),
    classId: getReferenceId(timetable.class),
    academicSessionId: timetable.academicSession,
    entries: timetable.entries.map((item) => ({
      _id: item._id ? String(item._id) : undefined,
      day: item.day,
      period: item.period,
      subjectId: getReferenceId(item.subject),
      teacherId: getReferenceId(item.teacher),
      startTime: item.startTime,
      endTime: item.endTime,
      venue: item.venue ?? "",
    })),
  };
}

async function getPopulatedTimetable(id: string) {
  return Timetable.findById(id)
    .populate("class", "name section academicSession")
    .populate("entries.subject", "name code")
    .populate(
      "entries.teacher",
      "firstName middleName lastName fullName",
    );
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const params = request.nextUrl.searchParams;

    const classId = params.get("classId")?.trim() ?? "";

    const academicSessionId =
      params.get("academicSessionId")?.trim() ?? "";

    if (
      !classId ||
      !mongoose.isValidObjectId(classId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid class ID is required.",
        },
        { status: 400 },
      );
    }

    if (!academicSessionId) {
      return NextResponse.json(
        {
          success: false,
          message: "Academic session is required.",
        },
        { status: 400 },
      );
    }

    const timetable = await Timetable.findOne({
      class: classId,
      academicSession: academicSessionId,
    });

    if (!timetable) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

    const populated = await getPopulatedTimetable(
      String(timetable._id),
    );

    return NextResponse.json({
      success: true,
      data: populated
        ? serializeTimetable(
            populated.toObject() as Parameters<
              typeof serializeTimetable
            >[0],
          )
        : null,
    });
  } catch (error) {
    console.error("GET TIMETABLE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to load timetable.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body: unknown = await request.json();
    const parsed = timetableSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ??
            "Invalid timetable data.",
        },
        { status: 400 },
      );
    }

    const {
      classId,
      academicSessionId,
      entries,
    } = parsed.data;

    if (!mongoose.isValidObjectId(classId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class ID.",
        },
        { status: 400 },
      );
    }

    // Validate subject and teacher IDs.
    for (const item of entries) {
      if (
        !mongoose.isValidObjectId(item.subjectId) ||
        !mongoose.isValidObjectId(item.teacherId)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid subject or teacher ID.",
          },
          { status: 400 },
        );
      }
    }

    // Prevent duplicate periods for the same day.
    const periodKeys = entries.map(
      (item) => `${item.day}-${item.period}`,
    );

    if (new Set(periodKeys).size !== periodKeys.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A day cannot have two entries for the same period.",
        },
        { status: 400 },
      );
    }

    const classItem = await Class.findById(classId);

    if (!classItem) {
      return NextResponse.json(
        {
          success: false,
          message: "Class not found.",
        },
        { status: 404 },
      );
    }

    if (classItem.academicSession !== academicSessionId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Timetable session must match the class academic session.",
        },
        { status: 400 },
      );
    }

    const subjectIds = [
      ...new Set(entries.map((item) => item.subjectId)),
    ];

    const teacherIds = [
      ...new Set(entries.map((item) => item.teacherId)),
    ];

    const [subjects, teachers] = await Promise.all([
      Subject.find({
        _id: { $in: subjectIds },
      }).select("_id"),

      Teacher.find({
        _id: { $in: teacherIds },
      }).select("_id"),
    ]);

    if (subjects.length !== subjectIds.length) {
      return NextResponse.json(
        {
          success: false,
          message: "One or more selected subjects were not found.",
        },
        { status: 404 },
      );
    }

    if (teachers.length !== teacherIds.length) {
      return NextResponse.json(
        {
          success: false,
          message: "One or more selected teachers were not found.",
        },
        { status: 404 },
      );
    }

    const existing = await Timetable.findOne({
      class: classId,
      academicSession: academicSessionId,
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A timetable already exists for this class and academic session. Update the existing timetable instead.",
        },
        { status: 409 },
      );
    }

    const timetable = await Timetable.create({
      class: classId,
      academicSession: academicSessionId,
      entries: entries.map((item) => ({
        day: item.day,
        period: item.period,
        subject: item.subjectId,
        teacher: item.teacherId,
        startTime: item.startTime,
        endTime: item.endTime,
        venue: item.venue,
      })),
    });

    const populated = await getPopulatedTimetable(
      String(timetable._id),
    );

    return NextResponse.json(
      {
        success: true,
        message: "Timetable created successfully.",
        data: populated
          ? serializeTimetable(
              populated.toObject() as Parameters<
                typeof serializeTimetable
              >[0],
            )
          : null,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("POST TIMETABLE ERROR:", error);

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
            "A timetable already exists for this class and academic session.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create timetable.",
      },
      { status: 500 },
    );
  }
}