import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Subject, {
  SubjectCategory,
  SubjectStatus,
} from "@/models/Subject";

const SUBJECT_CATEGORIES: readonly SubjectCategory[] = [
  "Core",
  "Elective",
  "Religious",
  "Other",
];

const SUBJECT_STATUSES: readonly SubjectStatus[] = [
  "Active",
  "Inactive",
];

function isSubjectCategory(
  value: string,
): value is SubjectCategory {
  return SUBJECT_CATEGORIES.includes(
    value as SubjectCategory,
  );
}

function isSubjectStatus(
  value: string,
): value is SubjectStatus {
  return SUBJECT_STATUSES.includes(
    value as SubjectStatus,
  );
}

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subject ID.",
        },
        {
          status: 400,
        },
      );
    }

    const subject =
      await Subject.findById(id).lean();

    if (!subject) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject not found.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: subject._id.toString(),
        name: subject.name,
        code: subject.code,
        description: subject.description ?? "",
        category: subject.category,
        status: subject.status,
        createdAt: subject.createdAt,
        updatedAt: subject.updatedAt,
      },
    });
  } catch (error) {
    console.error(
      "GET /api/subjects/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch subject.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subject ID.",
        },
        {
          status: 400,
        },
      );
    }

    const body = (await request.json()) as {
      name?: unknown;
      code?: unknown;
      description?: unknown;
      category?: unknown;
      status?: unknown;
    };

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const code =
      typeof body.code === "string"
        ? body.code.trim().toUpperCase()
        : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const categoryValue =
      typeof body.category === "string"
        ? body.category
        : "Core";

    const statusValue =
      typeof body.status === "string"
        ? body.status
        : "Active";

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject name is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (!code) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject code is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (!isSubjectCategory(categoryValue)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subject category.",
        },
        {
          status: 400,
        },
      );
    }

    if (!isSubjectStatus(statusValue)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subject status.",
        },
        {
          status: 400,
        },
      );
    }

    const existingSubject =
      await Subject.findOne({
        code,
        _id: {
          $ne: new mongoose.Types.ObjectId(id),
        },
      });

    if (existingSubject) {
      return NextResponse.json(
        {
          success: false,
          message: `Subject code "${code}" is already being used.`,
        },
        {
          status: 409,
        },
      );
    }

    const subject =
      await Subject.findByIdAndUpdate(
        id,
        {
          $set: {
            name,
            code,
            description,
            category: categoryValue,
            status: statusValue,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      ).lean();

    if (!subject) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject not found.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Subject updated successfully.",
      data: {
        id: subject._id.toString(),
        name: subject.name,
        code: subject.code,
        description: subject.description ?? "",
        category: subject.category,
        status: subject.status,
        createdAt: subject.createdAt,
        updatedAt: subject.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error(
      "PUT /api/subjects/[id] error:",
      error,
    );

    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A subject with this code already exists.",
        },
        {
          status: 409,
        },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update subject.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subject ID.",
        },
        {
          status: 400,
        },
      );
    }

    const subject =
      await Subject.findByIdAndDelete(id);

    if (!subject) {
      return NextResponse.json(
        {
          success: false,
          message: "Subject not found.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Subject deleted successfully.",
    });
  } catch (error) {
    console.error(
      "DELETE /api/subjects/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete subject.",
      },
      {
        status: 500,
      },
    );
  }
}
