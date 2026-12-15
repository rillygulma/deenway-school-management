import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import Teacher from "@/models/Teacher";
import cloudinary from "@/lib/cloudinary";

export const runtime = "nodejs";

const teacherUpdateSchema = z.object({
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
    .min(1, "Employee ID is required"),

  employmentType: z.enum([
    "Full Time",
    "Part Time",
    "Contract",
  ]),

  subjects: z
    .array(z.string())
    .default([]),

  classes: z
    .array(z.string())
    .default([]),

  joiningDate: z.coerce.date(),

  status: z
    .enum(["Active", "Inactive"])
    .default("Active"),

  profileImage: z
    .string()
    .optional()
    .default(""),

  profileImagePublicId: z
    .string()
    .optional()
    .default(""),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * GET /api/teachers/[id]
 */
export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher ID is required.",
        },
        { status: 400 },
      );
    }

    await connectDB();

    const teacher = await Teacher.findById(id)
      .select("-__v")
      .lean();

    if (!teacher) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher not found.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...teacher,
          id: String(teacher._id),
          _id: undefined,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET TEACHER ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch teacher.",
      },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/teachers/[id]
 */
export async function PUT(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher ID is required.",
        },
        { status: 400 },
      );
    }

    const body: unknown = await request.json();

    const parsed = teacherUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please correct the validation errors.",
          errors:
            parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectDB();

    const existingTeacher =
      await Teacher.findById(id);

    if (!existingTeacher) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher not found.",
        },
        { status: 404 },
      );
    }

    const data = parsed.data;

    const duplicateTeacher =
      await Teacher.findOne({
        _id: { $ne: id },
        $or: [
          { email: data.email },
          { employeeId: data.employeeId },
        ],
      });

    if (duplicateTeacher) {
      return NextResponse.json(
        {
          success: false,
          message:
            duplicateTeacher.email === data.email
              ? "Another teacher already uses this email."
              : "Another teacher already uses this employee ID.",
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

    const updatedTeacher =
      await Teacher.findByIdAndUpdate(
        id,
        {
          ...data,
          fullName,
        },
        {
          new: true,
          runValidators: true,
        },
      )
        .select("-__v")
        .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Teacher updated successfully.",
        data: {
          ...updatedTeacher,
          id: String(updatedTeacher?._id),
          _id: undefined,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("UPDATE TEACHER ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update teacher.",
      },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/teachers/[id]
 */
export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher ID is required.",
        },
        { status: 400 },
      );
    }

    await connectDB();

    const teacher =
      await Teacher.findById(id);

    if (!teacher) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher not found.",
        },
        { status: 404 },
      );
    }

    /*
     * Delete Cloudinary photo if one exists.
     */
    if (teacher.profileImagePublicId) {
      try {
        await cloudinary.uploader.destroy(
          teacher.profileImagePublicId,
          {
            resource_type: "image",
          },
        );
      } catch (cloudinaryError) {
        console.error(
          "CLOUDINARY DELETE ERROR:",
          cloudinaryError,
        );
      }
    }

    await Teacher.findByIdAndDelete(id);

    return NextResponse.json(
      {
        success: true,
        message: "Teacher deleted successfully.",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("DELETE TEACHER ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete teacher.",
      },
      { status: 500 },
    );
  }
}