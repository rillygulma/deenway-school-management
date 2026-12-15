import { NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Class from "@/models/Class";

export const runtime = "nodejs";

const updateClassSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Class name is required")
    .max(100, "Class name is too long"),

  section: z
    .string()
    .trim()
    .max(50, "Section is too long")
    .optional()
    .default(""),

  academicSession: z
    .string()
    .trim()
    .regex(
      /^\d{4}\/\d{4}$/,
      "Academic session must be in the format 2026/2027",
    ),

  classTeacher: z
    .string()
    .trim()
    .max(150, "Class teacher name is too long")
    .optional()
    .default(""),

  capacity: z
    .number()
    .int("Capacity must be a whole number")
    .min(1, "Capacity must be at least 1")
    .max(500, "Capacity cannot exceed 500"),

  status: z.enum([
    "Active",
    "Inactive",
  ]),
});

interface SafeClassItem {
  _id: unknown;
  name: string;
  section?: string;
  academicSession: string;
  classTeacher?: string;
  capacity: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

function toSafeClass(classItem: SafeClassItem) {
  return {
    id: String(classItem._id),
    _id: String(classItem._id),
    name: classItem.name,
    section: classItem.section || "",
    academicSession:
      classItem.academicSession,
    classTeacher:
      classItem.classTeacher || "",
    capacity: classItem.capacity,
    status: classItem.status,
    createdAt: classItem.createdAt,
    updatedAt: classItem.updatedAt,
  };
}

/**
 * GET /api/classes/[id]
 */
export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const { id } = await context.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class ID",
        },
        {
          status: 400,
        },
      );
    }

    await connectDB();

    const classItem =
      await Class.findById(id).lean();

    if (!classItem) {
      return NextResponse.json(
        {
          success: false,
          message: "Class not found",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,
      data: toSafeClass(classItem),
    });
  } catch (error) {
    console.error(
      "GET /api/classes/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch class",
      },
      {
        status: 500,
      },
    );
  }
}

/**
 * PUT /api/classes/[id]
 */
export async function PUT(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const { id } = await context.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class ID",
        },
        {
          status: 400,
        },
      );
    }

    await connectDB();

    const body: unknown =
      await request.json();

    const validation =
      updateClassSchema.safeParse(body);

    if (!validation.success) {
      const fieldErrors =
        validation.error.flatten().fieldErrors;

      console.error(
        "PUT /api/classes/[id] validation error:",
        fieldErrors,
      );

      return NextResponse.json(
        {
          success: false,
          message:
            "Please correct the class information.",
          errors: fieldErrors,
        },
        {
          status: 400,
        },
      );
    }

    const data = validation.data;

    const classItem =
      await Class.findById(id);

    if (!classItem) {
      return NextResponse.json(
        {
          success: false,
          message: "Class not found",
        },
        {
          status: 404,
        },
      );
    }

    const duplicate =
      await Class.findOne({
        _id: {
          $ne: id,
        },
        name: data.name,
        section: data.section,
        academicSession:
          data.academicSession,
      });

    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Another class with the same name, section and academic session already exists.",
        },
        {
          status: 409,
        },
      );
    }

    classItem.name = data.name;
    classItem.section = data.section;
    classItem.academicSession =
      data.academicSession;
    classItem.classTeacher =
      data.classTeacher;
    classItem.capacity = data.capacity;
    classItem.status = data.status;

    await classItem.save();

    return NextResponse.json({
      success: true,
      message:
        "Class updated successfully",
      data: toSafeClass(classItem),
    });
  } catch (error: unknown) {
    console.error(
      "PUT /api/classes/[id] error:",
      error,
    );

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
            "Another class with the same name, section and academic session already exists.",
        },
        {
          status: 409,
        },
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      error.name === "ValidationError"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Class validation failed.",
        },
        {
          status: 400,
        },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to update class",
      },
      {
        status: 500,
      },
    );
  }
}

/**
 * DELETE /api/classes/[id]
 */
export async function DELETE(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const { id } = await context.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class ID",
        },
        {
          status: 400,
        },
      );
    }

    await connectDB();

    const classItem =
      await Class.findById(id);

    if (!classItem) {
      return NextResponse.json(
        {
          success: false,
          message: "Class not found",
        },
        {
          status: 404,
        },
      );
    }

    await Class.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message:
        "Class deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE /api/classes/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to delete class",
      },
      {
        status: 500,
      },
    );
  }
}
