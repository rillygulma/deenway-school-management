import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";

import { connectDB } from "@/lib/mongodb";
import Student from "@/models/Student";

export const runtime = "nodejs";

const studentSchema = z.object({
  firstName: z.string().trim().min(2, "First name is required"),
  middleName: z.string().trim().optional().default(""),
  lastName: z.string().trim().min(2, "Last name is required"),

  dateOfBirth: z.coerce.date(),

  gender: z.enum(["Male", "Female"]),

  nationality: z.string().trim().min(2, "Nationality is required"),

  stateOfOrigin: z.string().trim().optional().default(""),

  address: z.string().trim().min(3, "Address is required"),

  profileImage: z.string().optional().default(""),

  admissionNo: z.string().trim().optional().default(""),

  academicSession: z
    .string()
    .regex(/^\d{4}\/\d{4}$/, "Invalid academic session"),

  className: z.string().trim().min(1, "Class is required"),

  previousSchool: z.string().trim().optional().default(""),

  guardianName: z.string().trim().min(2, "Guardian name is required"),

  guardianRelationship: z
    .string()
    .trim()
    .min(2, "Relationship is required"),

  guardianPhone: z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .refine(
    (value) => /^\+?\d{10,15}$/.test(value),
    "Enter a valid guardian phone number, e.g. 08031234567 or +2348031234567",
  ),

  guardianEmail: z
    .union([z.literal(""), z.string().trim().email()])
    .optional()
    .default(""),

  guardianAddress: z.string().trim().optional().default(""),

  emergencyName: z.string().trim().optional().default(""),

  emergencyPhone: z.string().trim().optional().default(""),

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
});

type StudentPayload = z.infer<typeof studentSchema>;

function createAdmissionNumber(session: string): string {
  const year = session.slice(0, 4);
  const suffix = randomInt(100000, 1000000);

  return `DWS-${year}-${suffix}`;
}

function createTemporaryPassword(): string {
  return `Dws@${randomInt(100000, 1000000)}`;
}

/**
 * Convert MongoDB _id into a frontend-safe id.
 *
 * IMPORTANT:
 * Never expose passwordHash.
 */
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
      [student.firstName, student.middleName, student.lastName]
        .filter(Boolean)
        .join(" "),

    dateOfBirth: student.dateOfBirth
      ? new Date(student.dateOfBirth).toISOString()
      : "",

    gender: student.gender,

    nationality: student.nationality,
    stateOfOrigin: student.stateOfOrigin ?? "",
    address: student.address,

    profileImage: student.profileImage ?? "",

    admissionNo: student.admissionNo,
    academicSession: student.academicSession,
    className: student.className,
    previousSchool: student.previousSchool ?? "",

    guardianName: student.guardianName,
    guardianRelationship: student.guardianRelationship,
    guardianPhone: student.guardianPhone,
    guardianEmail: student.guardianEmail ?? "",
    guardianAddress: student.guardianAddress ?? "",

    emergencyName: student.emergencyName ?? "",
    emergencyPhone: student.emergencyPhone ?? "",
    emergencyRelationship: student.emergencyRelationship ?? "",

    medicalConditions: student.medicalConditions ?? "",
    bloodGroup: student.bloodGroup ?? "",
    genotype: student.genotype ?? "",

    status: student.status,

    createdAt: student.createdAt,
    updatedAt: student.updatedAt,
  };
}

/**
 * POST
 * Create student
 */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    const parsed = studentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please correct the validation errors.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data: StudentPayload = parsed.data;

    await connectDB();

    let admissionNo = data.admissionNo;

    if (admissionNo) {
      const existingStudent = await Student.exists({
        admissionNo,
      });

      if (existingStudent) {
        return NextResponse.json(
          {
            success: false,
            message: "This admission number already exists.",
          },
          { status: 409 },
        );
      }
    } else {
      let attempts = 0;

      do {
        admissionNo = createAdmissionNumber(
          data.academicSession,
        );

        attempts += 1;

        const existingStudent = await Student.exists({
          admissionNo,
        });

        if (!existingStudent) {
          break;
        }

        if (attempts >= 10) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Unable to generate a unique admission number.",
            },
            { status: 500 },
          );
        }
      } while (attempts < 10);
    }

    const fullName = [
      data.firstName,
      data.middleName,
      data.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    const temporaryPassword =
      createTemporaryPassword();

    const passwordHash = await bcrypt.hash(
      temporaryPassword,
      12,
    );

    const student = await Student.create({
      ...data,
      fullName,
      admissionNo,
      passwordHash,
      status: "Active",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Student enrolled successfully.",
        student: toSafeStudent(student),
        temporaryPassword,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error(
      "STUDENT ENROLLMENT ERROR:",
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
            "Admission number already exists. Please try again.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to enroll student at this time.",
      },
      { status: 500 },
    );
  }
}

/**
 * GET
 * Get all students
 */
export async function GET(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(
      request.url,
    );

    const search =
      searchParams.get("search")?.trim() || "";

    const className =
      searchParams.get("className")?.trim() || "";

    const status =
      searchParams.get("status")?.trim() || "";

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.$or = [
        {
          firstName: {
            $regex: search,
            $options: "i",
          },
        },
        {
          middleName: {
            $regex: search,
            $options: "i",
          },
        },
        {
          lastName: {
            $regex: search,
            $options: "i",
          },
        },
        {
          fullName: {
            $regex: search,
            $options: "i",
          },
        },
        {
          admissionNo: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    if (
      className &&
      className !== "All Classes"
    ) {
      filter.className = className;
    }

    if (
      status &&
      status !== "All Statuses"
    ) {
      filter.status = status;
    }

    const students = await Student.find(filter)
      .sort({ createdAt: -1 })
      .select("-passwordHash")
      .lean();

    /**
     * THIS IS THE IMPORTANT FIX.
     *
     * Previously:
     *
     * data: students
     *
     * which exposed _id but not id.
     *
     * Now every student has:
     *
     * id: String(_id)
     */
    const safeStudents = students.map(
      (student) => toSafeStudent(student),
    );

    return NextResponse.json(
      {
        success: true,
        count: safeStudents.length,
        data: safeStudents,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "GET STUDENTS ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch students.",
      },
      { status: 500 },
    );
  }
}