import { NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import Student from "@/models/Student";

export const runtime = "nodejs";

const updateStudentSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name is required"),

  middleName: z
    .string()
    .trim()
    .optional()
    .default(""),

  lastName: z
    .string()
    .trim()
    .min(2, "Last name is required"),

  dateOfBirth: z.coerce.date(),

  gender: z.enum(["Male", "Female"]),

  nationality: z
    .string()
    .trim()
    .min(2, "Nationality is required"),

  stateOfOrigin: z
    .string()
    .trim()
    .optional()
    .default(""),

  address: z
    .string()
    .trim()
    .min(3, "Address is required"),

  profileImage: z
    .string()
    .optional()
    .default(""),

  admissionNo: z
    .string()
    .trim()
    .min(1, "Admission number is required"),

  academicSession: z
    .string()
    .regex(
      /^\d{4}\/\d{4}$/,
      "Invalid academic session",
    ),

  className: z
    .string()
    .trim()
    .min(1, "Class is required"),

  previousSchool: z
    .string()
    .trim()
    .optional()
    .default(""),

  guardianName: z
    .string()
    .trim()
    .min(2, "Guardian name is required"),

  guardianRelationship: z
    .string()
    .trim()
    .min(2, "Relationship is required"),

  guardianPhone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9\s()-]{7,20}$/,
      "Invalid guardian phone number",
    ),

  guardianEmail: z
    .union([
      z.literal(""),
      z.string().trim().email(),
    ])
    .optional()
    .default(""),

  guardianAddress: z
    .string()
    .trim()
    .optional()
    .default(""),

  emergencyName: z
    .string()
    .trim()
    .optional()
    .default(""),

  emergencyPhone: z
    .string()
    .trim()
    .optional()
    .default(""),

  emergencyRelationship: z
    .string()
    .trim()
    .optional()
    .default(""),

  medicalConditions: z
    .string()
    .trim()
    .optional()
    .default(""),

  bloodGroup: z
    .string()
    .trim()
    .optional()
    .default(""),

  genotype: z
    .string()
    .trim()
    .optional()
    .default(""),

  status: z
    .enum(["Active", "Pending", "Inactive"])
    .optional(),
});

type UpdateStudentPayload =
  z.infer<typeof updateStudentSchema>;

function toSafeStudent(student: {
  _id: unknown;

  firstName: string;
  middleName?: string;
  lastName: string;
  fullName?: string;

  dateOfBirth: Date;

  gender: "Male" | "Female";

  nationality: string;
  stateOfOrigin?: string;
  address: string;

  profileImage?: string;

  admissionNo: string;
  academicSession: string;
  className: string;
  previousSchool?: string;

  guardianName: string;
  guardianRelationship: string;
  guardianPhone: string;
  guardianEmail?: string;
  guardianAddress?: string;

  emergencyName?: string;
  emergencyPhone?: string;
  emergencyRelationship?: string;

  medicalConditions?: string;
  bloodGroup?: string;
  genotype?: string;

  status: string;

  createdAt: Date;
  updatedAt?: Date;
}) {
  return {
    id: String(student._id),

    firstName: student.firstName,
    middleName: student.middleName ?? "",
    lastName: student.lastName,

    fullName:
      student.fullName ||
      [
        student.firstName,
        student.middleName,
        student.lastName,
      ]
        .filter(Boolean)
        .join(" "),

    dateOfBirth: student.dateOfBirth
      ? new Date(
          student.dateOfBirth,
        ).toISOString()
      : "",

    gender: student.gender,

    nationality: student.nationality,
    stateOfOrigin: student.stateOfOrigin ?? "",
    address: student.address,

    profileImage:
      student.profileImage ?? "",

    admissionNo: student.admissionNo,
    academicSession:
      student.academicSession,

    className: student.className,

    previousSchool:
      student.previousSchool ?? "",

    guardianName:
      student.guardianName,

    guardianRelationship:
      student.guardianRelationship,

    guardianPhone:
      student.guardianPhone,

    guardianEmail:
      student.guardianEmail ?? "",

    guardianAddress:
      student.guardianAddress ?? "",

    emergencyName:
      student.emergencyName ?? "",

    emergencyPhone:
      student.emergencyPhone ?? "",

    emergencyRelationship:
      student.emergencyRelationship ?? "",

    medicalConditions:
      student.medicalConditions ?? "",

    bloodGroup:
      student.bloodGroup ?? "",

    genotype:
      student.genotype ?? "",

    status: student.status,

    createdAt: student.createdAt,
    updatedAt: student.updatedAt,
  };
}

/**
 * GET SINGLE STUDENT
 *
 * GET /api/students/:id
 */
export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    await connectDB();

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Student ID is required.",
        },
        { status: 400 },
      );
    }

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid student ID.",
        },
        { status: 400 },
      );
    }

    const student = await Student.findById(id)
      .select("-passwordHash")
      .lean();

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "Student not found.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        student: toSafeStudent(student),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "GET SINGLE STUDENT ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch student.",
      },
      { status: 500 },
    );
  }
}

/**
 * PUT
 *
 * PUT /api/students/:id
 */
export async function PUT(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    await connectDB();

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Student ID is required.",
        },
        { status: 400 },
      );
    }

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid student ID.",
        },
        { status: 400 },
      );
    }

    const body: unknown =
      await request.json();

    const parsed =
      updateStudentSchema.safeParse(body);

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

    const data: UpdateStudentPayload =
      parsed.data;

    const existingStudent =
      await Student.findById(id);

    if (!existingStudent) {
      return NextResponse.json(
        {
          success: false,
          message: "Student not found.",
        },
        { status: 404 },
      );
    }

    const admissionExists =
      await Student.exists({
        admissionNo: data.admissionNo,
        _id: { $ne: id },
      });

    if (admissionExists) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This admission number already belongs to another student.",
        },
        { status: 409 },
      );
    }

    const fullName = [
      data.firstName,
      data.middleName,
      data.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    existingStudent.firstName =
      data.firstName;

    existingStudent.middleName =
      data.middleName;

    existingStudent.lastName =
      data.lastName;

    existingStudent.fullName =
      fullName;

    existingStudent.dateOfBirth =
      data.dateOfBirth;

    existingStudent.gender =
      data.gender;

    existingStudent.nationality =
      data.nationality;

    existingStudent.stateOfOrigin =
      data.stateOfOrigin;

    existingStudent.address =
      data.address;

    existingStudent.profileImage =
      data.profileImage;

    existingStudent.admissionNo =
      data.admissionNo;

    existingStudent.academicSession =
      data.academicSession;

    existingStudent.className =
      data.className;

    existingStudent.previousSchool =
      data.previousSchool;

    existingStudent.guardianName =
      data.guardianName;

    existingStudent.guardianRelationship =
      data.guardianRelationship;

    existingStudent.guardianPhone =
      data.guardianPhone;

    existingStudent.guardianEmail =
      data.guardianEmail;

    existingStudent.guardianAddress =
      data.guardianAddress;

    existingStudent.emergencyName =
      data.emergencyName;

    existingStudent.emergencyPhone =
      data.emergencyPhone;

    existingStudent.emergencyRelationship =
      data.emergencyRelationship;

    existingStudent.medicalConditions =
      data.medicalConditions;

    existingStudent.bloodGroup =
      data.bloodGroup;

    existingStudent.genotype =
      data.genotype;

    if (data.status) {
      existingStudent.status =
        data.status;
    }

    await existingStudent.save();

    return NextResponse.json(
      {
        success: true,
        message:
          "Student updated successfully.",
        student:
          toSafeStudent(existingStudent),
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error(
      "UPDATE STUDENT ERROR:",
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
            "Admission number already exists.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to update student.",
      },
      { status: 500 },
    );
  }
}

/**
 * DELETE
 *
 * DELETE /api/students/:id
 */
export async function DELETE(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    await connectDB();

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Student ID is required.",
        },
        { status: 400 },
      );
    }

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid student ID.",
        },
        { status: 400 },
      );
    }

    const student =
      await Student.findById(id);

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "Student not found.",
        },
        { status: 404 },
      );
    }

    await Student.findByIdAndDelete(id);

    return NextResponse.json(
      {
        success: true,
        message: `${student.fullName} has been deleted successfully.`,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "DELETE STUDENT ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to delete student.",
      },
      { status: 500 },
    );
  }
}