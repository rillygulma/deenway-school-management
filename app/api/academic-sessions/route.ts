import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb";
import AcademicSession from "@/models/AcademicSession";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();

    const sessions = await AcademicSession.find({})
      .sort({
        isCurrent: -1,
        startDate: -1,
      })
      .lean();

    return NextResponse.json({
      success: true,
      count: sessions.length,
      data: sessions.map((session) => ({
        id: session._id.toString(),
        _id: session._id.toString(),
        name: session.name,
        startDate: session.startDate,
        endDate: session.endDate,
        status: session.status,
        isCurrent: session.isCurrent,
      })),
    });
  } catch (error) {
    console.error(
      "GET /api/academic-sessions error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch academic sessions",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const startDate = body.startDate;
    const endDate = body.endDate;

    const status =
      body.status === "Inactive"
        ? "Inactive"
        : "Active";

    const isCurrent =
      typeof body.isCurrent === "boolean"
        ? body.isCurrent
        : false;

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          message: "Academic session name is required",
        },
        { status: 400 }
      );
    }

    if (!startDate || !endDate) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Start date and end date are required",
        },
        { status: 400 }
      );
    }

    const parsedStartDate = new Date(startDate);
    const parsedEndDate = new Date(endDate);

    if (
      Number.isNaN(parsedStartDate.getTime()) ||
      Number.isNaN(parsedEndDate.getTime())
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid start date or end date",
        },
        { status: 400 }
      );
    }

    if (parsedEndDate < parsedStartDate) {
      return NextResponse.json(
        {
          success: false,
          message:
            "End date cannot be before start date",
        },
        { status: 400 }
      );
    }

    /**
     * Prevent duplicate session names.
     */
    const existingSession =
      await AcademicSession.findOne({
        name: {
          $regex: `^${name.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          )}$`,
          $options: "i",
        },
      });

    if (existingSession) {
      return NextResponse.json(
        {
          success: false,
          message:
            "An academic session with this name already exists",
        },
        { status: 409 }
      );
    }

    /**
     * Only one session can be current.
     */
    if (isCurrent) {
      await AcademicSession.updateMany(
        {
          isCurrent: true,
        },
        {
          $set: {
            isCurrent: false,
          },
        }
      );
    }

    const session = await AcademicSession.create({
      name,
      startDate: parsedStartDate,
      endDate: parsedEndDate,
      status,
      isCurrent,
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Academic session created successfully",
        data: {
          id: session._id.toString(),
          _id: session._id.toString(),
          name: session.name,
          startDate: session.startDate,
          endDate: session.endDate,
          status: session.status,
          isCurrent: session.isCurrent,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "POST /api/academic-sessions error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to create academic session",
      },
      { status: 500 }
    );
  }
}