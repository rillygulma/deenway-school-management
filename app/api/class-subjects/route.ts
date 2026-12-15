import { NextResponse } from "next/server";
import { z } from "zod";

import { connectDB } from "@/lib/mongodb";
import ClassSubject from "@/models/ClassSubject";
import Subject from "@/models/Subject";
import Teacher from "@/models/Teacher";

export const runtime = "nodejs";

const assignmentSchema = z.object({
  classId: z
    .string()
    .min(1, "Class is required"),

  subject: z
    .string()
    .min(1, "Subject is required"),

  teacher: z
    .string()
    .optional()
    .nullable(),

  academicSession: z
    .string()
    .trim()
    .min(
      4,
      "Academic session is required",
    ),

  periodsPerWeek: z
    .number()
    .int()
    .min(1)
    .max(20),

  status: z
    .enum(["Active", "Inactive"])
    .default("Active"),
});

export async function GET(
  request: Request,
) {
  try {
    await connectDB();

    const { searchParams } =
      new URL(request.url);

    const classId =
      searchParams.get("classId");

    const academicSession =
      searchParams.get(
        "academicSession",
      );

    const filter: Record<
      string,
      string
    > = {};

    if (classId) {
      filter.classId = classId;
    }

    if (academicSession) {
      filter.academicSession =
        academicSession;
    }

    const assignments =
      await ClassSubject.find(filter)
        .populate({
          path: "subject",
          select:
            "name code category status",
        })
        .populate({
          path: "teacher",
          select:
            "firstName middleName lastName fullName employeeId",
        })
        .sort({ createdAt: -1 })
        .lean();

    return NextResponse.json({
      success: true,
      count: assignments.length,
      data: assignments.map(
        (assignment) => ({
          id: String(assignment._id),

          classId: String(
            assignment.classId,
          ),

          subject:
            assignment.subject,

          teacher:
            assignment.teacher,

          academicSession:
            assignment.academicSession,

          periodsPerWeek:
            assignment.periodsPerWeek,

          status:
            assignment.status,

          createdAt:
            assignment.createdAt,

          updatedAt:
            assignment.updatedAt,
        }),
      ),
    });
  } catch (error) {
    console.error(
      "GET CLASS SUBJECTS ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to fetch class subjects.",
      },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
) {
  try {
    const body: unknown =
      await request.json();

    const parsed =
      assignmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please correct the validation errors.",
          errors:
            parsed.error.flatten()
              .fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    const data = parsed.data;

    const subject =
      await Subject.findById(
        data.subject,
      );

    if (!subject) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject not found.",
        },
        { status: 404 },
      );
    }

    if (data.teacher) {
      const teacher =
        await Teacher.findById(
          data.teacher,
        );

      if (!teacher) {
        return NextResponse.json(
          {
            success: false,
            message: "Teacher not found.",
          },
          { status: 404 },
        );
      }
    }

    const existing =
      await ClassSubject.findOne({
        classId: data.classId,
        subject: data.subject,
        academicSession:
          data.academicSession,
      });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This subject is already assigned to this class for the selected academic session.",
        },
        { status: 409 },
      );
    }

    const assignment =
      await ClassSubject.create({
        classId: data.classId,
        subject: data.subject,
        teacher: data.teacher || null,
        academicSession:
          data.academicSession,
        periodsPerWeek:
          data.periodsPerWeek,
        status: data.status,
      });

    const populated =
      await ClassSubject.findById(
        assignment._id,
      )
        .populate({
          path: "subject",
          select:
            "name code category status",
        })
        .populate({
          path: "teacher",
          select:
            "firstName middleName lastName fullName employeeId",
        })
        .lean();

    return NextResponse.json(
      {
        success: true,
        message:
          "Subject assigned to class successfully.",
        data: {
          ...populated,
          id: String(
            populated?._id,
          ),
          _id: undefined,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "CREATE CLASS SUBJECT ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to assign subject to class.",
      },
      { status: 500 },
    );
  }
}