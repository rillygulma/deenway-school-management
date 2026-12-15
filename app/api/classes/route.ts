import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import Class from "@/models/Class";
import ClassAssignment from "@/models/ClassAssignment";

export const runtime = "nodejs";

/**
 * Class validation schema
 *
 * academicSession must be in the format:
 * 2026/2027
 */
const classSchema = z.object({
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

  status: z
    .enum(["Active", "Inactive"])
    .default("Active"),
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
    academicSession: classItem.academicSession,
    classTeacher: classItem.classTeacher || "",
    capacity: classItem.capacity,
    status: classItem.status,
    createdAt: classItem.createdAt,
    updatedAt: classItem.updatedAt,
  };
}

/**
 * GET /api/classes
 *
 * Optional query parameters:
 *
 * ?academicSession=2026/2027
 * ?status=Active
 * ?search=JSS
 */
export async function GET(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const academicSession =
      searchParams.get("academicSession")?.trim() || "";

    const status = searchParams.get("status");

    const search =
      searchParams.get("search")?.trim() || "";

    const filter: Record<string, unknown> = {};

    if (academicSession) {
      filter.academicSession = academicSession;
    }

    if (status === "Active" || status === "Inactive") {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          section: {
            $regex: search,
            $options: "i",
          },
        },
        {
          classTeacher: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    const classes = await Class.find(filter)
      .sort({
        name: 1,
        section: 1,
      })
      .lean();

    const data = await Promise.all(
      classes.map(async (classItem) => {
        const studentCount =
          await ClassAssignment.countDocuments({
            class: classItem._id,
            academicSession:
              classItem.academicSession,
            status: "Active",
          });

        return {
          ...toSafeClass(classItem),
          studentCount,
        };
      }),
    );

    return NextResponse.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error(
      "GET /api/classes error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch classes",
      },
      {
        status: 500,
      },
    );
  }
}

/**
 * POST /api/classes
 */
export async function POST(request: Request) {
  try {
    await connectDB();

    const body: unknown = await request.json();

    const validation =
      classSchema.safeParse(body);

    if (!validation.success) {
      const fieldErrors =
        validation.error.flatten().fieldErrors;

      console.error(
        "POST /api/classes validation error:",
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

    /**
     * Prevent duplicate:
     * same class + section + academic session
     */
    const existingClass =
      await Class.findOne({
        name: data.name,
        section: data.section,
        academicSession:
          data.academicSession,
      });

    if (existingClass) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This class already exists for the selected academic session.",
        },
        {
          status: 409,
        },
      );
    }

    const newClass = await Class.create({
      name: data.name,
      section: data.section,
      academicSession:
        data.academicSession,
      classTeacher: data.classTeacher,
      capacity: data.capacity,
      status: data.status,
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Class created successfully",
        data: toSafeClass(newClass),
      },
      {
        status: 201,
      },
    );
  } catch (error: unknown) {
    console.error(
      "POST /api/classes error:",
      error,
    );

    /**
     * MongoDB duplicate-key error
     */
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
            "This class already exists for the selected academic session.",
        },
        {
          status: 409,
        },
      );
    }

    /**
     * Mongoose validation error
     */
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
          "Failed to create class",
      },
      {
        status: 500,
      },
    );
  }
}
