import { NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import Student from "@/models/Student";
import Class from "@/models/Class";
import ClassAssignment from "@/models/ClassAssignment";

export const runtime = "nodejs";

const updateAssignmentSchema = z.object({
  classId: z
    .string()
    .trim()
    .min(1, "Class is required"),
});

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * PUT /api/class-assignments/[id]
 *
 * Change a student's class within
 * the same academic session.
 */
export async function PUT(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const { id } = await context.params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid assignment ID",
        },
        { status: 400 },
      );
    }

    await connectDB();

    const body = await request.json();

    const validation =
      updateAssignmentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid assignment data",
          errors:
            validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const assignment =
      await ClassAssignment.findById(id);

    if (!assignment) {
      return NextResponse.json(
        {
          success: false,
          message: "Class assignment not found",
        },
        { status: 404 },
      );
    }

    const { classId } = validation.data;

    if (!isValidObjectId(classId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid class ID",
        },
        { status: 400 },
      );
    }

    const newClass =
      await Class.findById(classId);

    if (!newClass) {
      return NextResponse.json(
        {
          success: false,
          message: "Class not found",
        },
        { status: 404 },
      );
    }

    if (newClass.status !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Students cannot be assigned to an inactive class",
        },
        { status: 400 },
      );
    }

    if (
      newClass.academicSession !==
      assignment.academicSession
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The selected class does not belong to this academic session",
        },
        { status: 400 },
      );
    }

    if (
      assignment.class.toString() ===
      newClass._id.toString()
    ) {
      return NextResponse.json({
        success: true,
        message:
          "Student is already assigned to this class",
      });
    }

    /**
     * Check class capacity.
     */
    const studentCount =
      await ClassAssignment.countDocuments({
        class: newClass._id,
        academicSession:
          assignment.academicSession,
        status: "Active",
        _id: {
          $ne: assignment._id,
        },
      });

    if (
      typeof newClass.capacity === "number" &&
      studentCount >= newClass.capacity
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The selected class has reached its maximum capacity",
        },
        { status: 409 },
      );
    }

    /**
     * Update assignment.
     */
    assignment.class = newClass._id;

    assignment.status = "Active";

    await assignment.save();

    /**
     * Synchronize Student document.
     */
    const student = await Student.findById(
      assignment.student,
    );

    if (student) {
      student.className = newClass.section
        ? `${newClass.name} ${newClass.section}`
        : newClass.name;

      student.academicSession =
        assignment.academicSession;

      await student.save();
    }

    const populatedAssignment =
      await ClassAssignment.findById(
        assignment._id,
      )
        .populate({
          path: "student",
          select:
            "firstName middleName lastName admissionNo profileImage gender status",
        })
        .populate({
          path: "class",
          select:
            "name section academicSession classTeacher capacity status",
        })
        .lean();

    return NextResponse.json({
      success: true,
      message:
        "Student class updated successfully",
      data: populatedAssignment,
    });
  } catch (error: unknown) {
    console.error(
      "PUT /api/class-assignments/[id] error:",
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
            "This student already has a class assignment for this academic session",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to update class assignment",
      },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/class-assignments/[id]
 */
export async function DELETE(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const { id } = await context.params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid assignment ID",
        },
        { status: 400 },
      );
    }

    await connectDB();

    const assignment =
      await ClassAssignment.findById(id);

    if (!assignment) {
      return NextResponse.json(
        {
          success: false,
          message: "Class assignment not found",
        },
        { status: 404 },
      );
    }

    const studentId = assignment.student;

    await ClassAssignment.findByIdAndDelete(id);

    /**
     * Clear Student's current class only when
     * this assignment is the student's current session.
     */
    const student =
      await Student.findById(studentId);

    if (
      student &&
      student.academicSession ===
        assignment.academicSession
    ) {
      student.className = "";
      await student.save();
    }

    return NextResponse.json({
      success: true,
      message:
        "Class assignment removed successfully",
    });
  } catch (error: unknown) {
    console.error(
      "DELETE /api/class-assignments/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to remove class assignment",
      },
      { status: 500 },
    );
  }
}