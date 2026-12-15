import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Timetable from "@/models/Timetable";
import "@/models/Class";
import "@/models/Subject";
import "@/models/Teacher";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const classId = searchParams.get("classId");
    const academicSession =
      searchParams.get("academicSession");

    const filter: {
      classId?: Types.ObjectId;
      academicSession?: string;
    } = {};

    if (classId) {
      if (!Types.ObjectId.isValid(classId)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid class ID",
          },
          { status: 400 },
        );
      }

      filter.classId = new Types.ObjectId(classId);
    }

    if (academicSession) {
      filter.academicSession =
        academicSession.trim();
    }

    const timetables = await Timetable.find(filter)
      .populate("classId", "name className")
      .populate("subject", "name code")
      .populate("teacher", "fullName firstName middleName lastName")
      .sort({
        day: 1,
        periodNumber: 1,
      })
      .lean();

    return NextResponse.json({
      success: true,
      data: timetables,
    });
  } catch (error: unknown) {
    console.error(
      "GET /api/timetables error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch timetable",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      classId,
      academicSession,
      day,
      periodNumber,
      startTime,
      endTime,
      subject,
      teacher,
      venue,
    } = body;

    if (
      !classId ||
      !academicSession ||
      !day ||
      !periodNumber ||
      !startTime ||
      !endTime ||
      !subject ||
      !venue
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Class, academic session, day, period, time, subject and venue are required",
        },
        { status: 400 },
      );
    }

    if (!Types.ObjectId.isValid(classId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class ID",
        },
        { status: 400 },
      );
    }

    if (!Types.ObjectId.isValid(subject)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subject ID",
        },
        { status: 400 },
      );
    }

    if (
      teacher &&
      !Types.ObjectId.isValid(teacher)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid teacher ID",
        },
        { status: 400 },
      );
    }

    const existing = await Timetable.findOne({
      classId,
      academicSession:
        String(academicSession).trim(),
      day,
      periodNumber: Number(periodNumber),
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A timetable entry already exists for this class, day and period",
        },
        { status: 409 },
      );
    }

    const timetable = await Timetable.create({
      classId,
      academicSession:
        String(academicSession).trim(),
      day,
      periodNumber: Number(periodNumber),
      startTime,
      endTime,
      subject,
      teacher: teacher || null,
      venue: String(venue).trim(),
    });

    const populatedTimetable =
      await Timetable.findById(timetable._id)
        .populate("classId", "name className")
        .populate("subject", "name code")
        .populate(
          "teacher",
          "fullName firstName middleName lastName",
        )
        .lean();

    return NextResponse.json(
      {
        success: true,
        data: populatedTimetable,
        message:
          "Timetable entry created successfully",
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error(
      "POST /api/timetables error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to create timetable entry",
      },
      { status: 500 },
    );
  }
}