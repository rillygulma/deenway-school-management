import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import Teacher from "@/models/Teacher";

export const runtime = "nodejs";

const teacherSchema = z.object({
  firstName: z.string().trim().min(2, "First name is required"),

  middleName: z.string().trim().optional().default(""),

  lastName: z.string().trim().min(2, "Last name is required"),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address"),

  phone: z
    .string()
    .trim()
    .min(7, "Phone number is required"),

  gender: z.enum(["Male", "Female"]),

  dateOfBirth: z.coerce.date(),

  address: z
    .string()
    .trim()
    .min(3, "Address is required"),

  qualification: z
    .string()
    .trim()
    .min(2, "Qualification is required"),

  specialization: z
    .string()
    .trim()
    .optional()
    .default(""),

  employeeId: z
    .string()
    .trim()
    .optional()
    .default(""),

  employmentType: z.enum([
    "Full Time",
    "Part Time",
    "Contract",
  ]),

  subjects: z.array(z.string()).default([]),

  classes: z.array(z.string()).default([]),

  joiningDate: z.coerce.date(),

  status: z
    .enum(["Active", "Inactive"])
    .default("Active"),

  // Teacher profile photo
  profileImage: z
    .string()
    .trim()
    .optional()
    .default(""),

  profileImagePublicId: z
    .string()
    .trim()
    .optional()
    .default(""),
});

type TeacherPayload = z.infer<typeof teacherSchema>;

function generateEmployeeId() {
  const number = Math.floor(
    100000 + Math.random() * 900000,
  );

  return `DWS-T-${number}`;
}

function toSafeTeacher(teacher: {
  _id: unknown;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  dateOfBirth?: Date;
  address?: string;
  qualification: string;
  specialization?: string;
  employeeId: string;
  employmentType: string;
  subjects?: string[];
  classes?: string[];
  joiningDate?: Date;
  status: string;
  profileImage?: string;
  profileImagePublicId?: string;
  createdAt: Date;
  updatedAt?: Date;
}) {
  return {
    id: String(teacher._id),

    firstName: teacher.firstName,

    middleName: teacher.middleName ?? "",

    lastName: teacher.lastName,

    fullName: [
      teacher.firstName,
      teacher.middleName,
      teacher.lastName,
    ]
      .filter(Boolean)
      .join(" "),

    email: teacher.email,

    phone: teacher.phone,

    gender: teacher.gender,

    dateOfBirth: teacher.dateOfBirth ?? null,

    address: teacher.address ?? "",

    qualification: teacher.qualification,

    specialization:
      teacher.specialization ?? "",

    employeeId: teacher.employeeId,

    employmentType: teacher.employmentType,

    subjects: teacher.subjects ?? [],

    classes: teacher.classes ?? [],

    joiningDate: teacher.joiningDate ?? null,

    status: teacher.status,

    // Profile photo
    profileImage: teacher.profileImage ?? "",

    profileImagePublicId:
      teacher.profileImagePublicId ?? "",

    createdAt: teacher.createdAt,

    updatedAt: teacher.updatedAt ?? null,
  };
}

/**
 * GET /api/teachers
 *
 * Supports:
 * ?search=
 * ?status=
 */
export async function GET(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(
      request.url,
    );

    const search =
      searchParams.get("search")?.trim() || "";

    const status =
      searchParams.get("status")?.trim() || "";

    const filter: Record<
      string,
      unknown
    > = {};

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
          email: {
            $regex: search,
            $options: "i",
          },
        },
        {
          employeeId: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    if (status && status !== "All") {
      filter.status = status;
    }

    const teachers = await Teacher.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: teachers.length,
      data: teachers.map((teacher) =>
        toSafeTeacher(teacher),
      ),
    });
  } catch (error) {
    console.error(
      "GET TEACHERS ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch teachers.",
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/teachers
 */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    const parsed =
      teacherSchema.safeParse(body);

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

    const data: TeacherPayload = parsed.data;

    await connectDB();

    let employeeId = data.employeeId;

    if (!employeeId) {
      employeeId = generateEmployeeId();
    }

    const existingTeacher =
      await Teacher.findOne({
        $or: [
          { employeeId },
          { email: data.email },
        ],
      });

    if (existingTeacher) {
      return NextResponse.json(
        {
          success: false,
          message:
            existingTeacher.employeeId ===
            employeeId
              ? "Employee ID already exists."
              : "A teacher with this email already exists.",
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

    const teacher =
      await Teacher.create({
        ...data,
        employeeId,
        fullName,
      });

    return NextResponse.json(
      {
        success: true,
        message:
          "Teacher created successfully.",
        data: toSafeTeacher(teacher),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "CREATE TEACHER ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to create teacher.",
      },
      { status: 500 },
    );
  }
}