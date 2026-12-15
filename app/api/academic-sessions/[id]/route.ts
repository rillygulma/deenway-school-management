import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import AcademicSession from "@/models/AcademicSession";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function serializeSession(session: {
  _id: mongoose.Types.ObjectId;
  name: string;
  startDate: Date;
  endDate: Date;
  status: "Active" | "Inactive" | "Completed";
  isCurrent: boolean;
}) {
  return {
    id: session._id.toString(),
    _id: session._id.toString(),
    name: session.name,
    startDate: session.startDate,
    endDate: session.endDate,
    status: session.status,
    isCurrent: session.isCurrent,
  };
}

/**
 * GET /api/academic-sessions/[id]
 */
export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid academic session ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const session = await AcademicSession.findById(id).lean();

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          message: "Academic session not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: serializeSession(session),
    });
  } catch (error) {
    console.error(
      "GET /api/academic-sessions/[id] error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch academic session",
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/academic-sessions/[id]
 */
export async function PUT(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    console.log("PUT academic session ID:", id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid academic session ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await AcademicSession.findById(id);

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          message: "Academic session not found",
        },
        { status: 404 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : existing.name;

    const startDate =
      typeof body.startDate === "string"
        ? body.startDate
        : existing.startDate;

    const endDate =
      typeof body.endDate === "string"
        ? body.endDate
        : existing.endDate;

    const status =
      body.status === "Inactive"
        ? "Inactive"
        : body.status === "Active"
          ? "Active"
          : existing.status;

    const isCurrent =
      typeof body.isCurrent === "boolean"
        ? body.isCurrent
        : existing.isCurrent;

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
          message: "Start date and end date are required",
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
          message: "End date cannot be before start date",
        },
        { status: 400 }
      );
    }

    /**
     * Prevent duplicate academic session names.
     *
     * Example:
     * 2026/2027 cannot be created twice.
     */
    const duplicate = await AcademicSession.findOne({
      name: {
        $regex: `^${name.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        )}$`,
        $options: "i",
      },
      _id: { $ne: id },
    });

    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message: "An academic session with this name already exists",
        },
        { status: 409 }
      );
    }

    /**
     * Only one academic session can be current.
     */
    if (isCurrent) {
      await AcademicSession.updateMany(
        {
          _id: { $ne: id },
          isCurrent: true,
        },
        {
          $set: {
            isCurrent: false,
          },
        }
      );
    }

    existing.name = name;
    existing.startDate = parsedStartDate;
    existing.endDate = parsedEndDate;
    existing.status = status;
    existing.isCurrent = isCurrent;

    const updatedSession = await existing.save();

    return NextResponse.json({
      success: true,
      message: "Academic session updated successfully",
      data: serializeSession(updatedSession),
    });
  } catch (error) {
    console.error(
      "PUT /api/academic-sessions/[id] error:",
      error
    );

    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update academic session",
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/academic-sessions/[id]
 */
export async function DELETE(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid academic session ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const session = await AcademicSession.findById(id);

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          message: "Academic session not found",
        },
        { status: 404 }
      );
    }

    if (session.isCurrent) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The current academic session cannot be deleted",
        },
        { status: 400 }
      );
    }

    await AcademicSession.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Academic session deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE /api/academic-sessions/[id] error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete academic session",
      },
      { status: 500 }
    );
  }
}