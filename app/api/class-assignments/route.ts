import { NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import Student from "@/models/Student";
import Class from "@/models/Class";
import ClassAssignment from "@/models/ClassAssignment";

export const runtime = "nodejs";

const academicSessionRegex = /^\d{4}\/\d{4}$/;

const assignmentSchema = z.object({
  studentId: z.string().trim().min(1, "Student is required"),
  classId: z.string().trim().min(1, "Class is required"),
  academicSession: z
    .string()
    .trim()
    .regex(
      academicSessionRegex,
      "Academic session must be in the format 2026/2027",
    ),
});

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred";
}

/**
 * GET /api/class-assignments
 *
 * Examples:
 * /api/class-assignments
 * /api/class-assignments?academicSession=2026/2027
 * /api/class-assignments?studentId=...
 * /api/class-assignments?classId=...
 * /api/class-assignments?classId=...&academicSession=2026/2027&status=Active
 */
export async function GET(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const academicSession = searchParams.get("academicSession");
    const studentId = searchParams.get("studentId");
    const classId = searchParams.get("classId");
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {};

    if (academicSession) {
      if (!academicSessionRegex.test(academicSession)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Academic session must be in the format 2026/2027",
          },
          { status: 400 },
        );
      }

      filter.academicSession = academicSession;
    }

    if (studentId) {
      if (!isValidObjectId(studentId)) {
        return NextResponse.json(
          { success: false, message: "Invalid student ID" },
          { status: 400 },
        );
      }

      filter.student = new mongoose.Types.ObjectId(studentId);
    }

    if (classId) {
      if (!isValidObjectId(classId)) {
        return NextResponse.json(
          { success: false, message: "Invalid class ID" },
          { status: 400 },
        );
      }

      filter.class = new mongoose.Types.ObjectId(classId);
    }

    if (status) {
      const allowedStatuses = [
        "Active",
        "Completed",
        "Transferred",
      ];

      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid assignment status",
          },
          { status: 400 },
        );
      }

      filter.status = status;
    }

    const assignments = await ClassAssignment.find(filter)
      .populate({
        path: "student",
        select:
          "firstName middleName lastName fullName admissionNo profileImage profilePicture gender status",
      })
      .populate({
        path: "class",
        select:
          "name section academicSession classTeacher capacity status",
      })
      .sort({ createdAt: -1 })
      .lean();

    const data = assignments.map((assignment) => {
      const student = assignment.student as unknown as
        | {
            _id: mongoose.Types.ObjectId;
            firstName?: string;
            middleName?: string;
            lastName?: string;
            fullName?: string;
            admissionNo?: string;
            profileImage?: string;
            profilePicture?: string;
            gender?: string;
            status?: string;
          }
        | null;

      const classItem = assignment.class as unknown as
        | {
            _id: mongoose.Types.ObjectId;
            name?: string;
            section?: string;
            academicSession?: string;
            classTeacher?: string;
            capacity?: number;
            status?: string;
          }
        | null;

      return {
        ...assignment,
        id: String(assignment._id),
        student: student
          ? {
              ...student,
              id: String(student._id),
              _id: String(student._id),
            }
          : null,
        class: classItem
          ? {
              ...classItem,
              id: String(classItem._id),
              _id: String(classItem._id),
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error: unknown) {
    console.error("GET /api/class-assignments error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch class assignments",
        error:
          process.env.NODE_ENV === "development"
            ? getErrorMessage(error)
            : undefined,
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/class-assignments
 *
 * Assign a student to a class for an academic session.
 */
export async function POST(request: Request) {
  try {
    await connectDB();

    const body: unknown = await request.json();
    const validation = assignmentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid assignment data",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { studentId, classId, academicSession } = validation.data;

    if (!isValidObjectId(studentId) || !isValidObjectId(classId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid student or class ID",
        },
        { status: 400 },
      );
    }

    const [student, classItem] = await Promise.all([
      Student.findById(studentId),
      Class.findById(classId),
    ]);

    if (!student) {
      return NextResponse.json(
        { success: false, message: "Student not found" },
        { status: 404 },
      );
    }

    if (!classItem) {
      return NextResponse.json(
        { success: false, message: "Class not found" },
        { status: 404 },
      );
    }

    if (student.status !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: "Only active students can be assigned to a class",
        },
        { status: 400 },
      );
    }

    if (classItem.status !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: "Students cannot be assigned to an inactive class",
        },
        { status: 400 },
      );
    }

    if (classItem.academicSession !== academicSession) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The selected class does not belong to the selected academic session",
        },
        { status: 400 },
      );
    }

    const existingAssignment = await ClassAssignment.findOne({
      student: studentId,
      academicSession,
    });

    if (existingAssignment) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This student already has a class assignment for this academic session",
        },
        { status: 409 },
      );
    }

    const studentCount = await ClassAssignment.countDocuments({
      class: classId,
      academicSession,
      status: "Active",
    });

    if (
      typeof classItem.capacity === "number" &&
      classItem.capacity > 0 &&
      studentCount >= classItem.capacity
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This class has reached its maximum capacity",
        },
        { status: 409 },
      );
    }

    const assignment = await ClassAssignment.create({
      student: studentId,
      class: classId,
      academicSession,
      assignedAt: new Date(),
      status: "Active",
    });

    // Keep the Student document synchronized with the assignment.
    student.className = classItem.section
      ? `${classItem.name} ${classItem.section}`
      : classItem.name;

    student.academicSession = academicSession;

    await student.save();

    const populatedAssignment = await ClassAssignment.findById(
      assignment._id,
    )
      .populate({
        path: "student",
        select:
          "firstName middleName lastName fullName admissionNo profileImage profilePicture gender status",
      })
      .populate({
        path: "class",
        select:
          "name section academicSession classTeacher capacity status",
      })
      .lean();

    if (!populatedAssignment) {
      return NextResponse.json(
        {
          success: true,
          message: "Student assigned successfully",
          data: { id: String(assignment._id) },
        },
        { status: 201 },
      );
    }

    const assignedStudent =
      populatedAssignment.student as unknown as
        | { _id: mongoose.Types.ObjectId }
        | null;

    const assignedClass =
      populatedAssignment.class as unknown as
        | { _id: mongoose.Types.ObjectId }
        | null;

    return NextResponse.json(
      {
        success: true,
        message: "Student assigned to class successfully",
        data: {
          ...populatedAssignment,
          id: String(populatedAssignment._id),
          student: assignedStudent
            ? {
                ...assignedStudent,
                id: String(assignedStudent._id),
                _id: String(assignedStudent._id),
              }
            : null,
          class: assignedClass
            ? {
                ...assignedClass,
                id: String(assignedClass._id),
                _id: String(assignedClass._id),
              }
            : null,
        },
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("POST /api/class-assignments error:", error);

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
            "This student already has a class assignment for this academic session",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to assign student to class",
        error:
          process.env.NODE_ENV === "development"
            ? getErrorMessage(error)
            : undefined,
      },
      { status: 500 },
    );
  }
}
