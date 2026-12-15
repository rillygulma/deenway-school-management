import { NextRequest, NextResponse } from "next/server";
import{ connectDB } from "@/lib/mongodb";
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

export async function GET(
  request: NextRequest,
) {
  try {
    await connectDB();

    const { searchParams } = new URL(
      request.url,
    );

    const search =
      searchParams.get("search")?.trim() ?? "";

    const categoryParam =
      searchParams.get("category")?.trim() ?? "";

    const statusParam =
      searchParams.get("status")?.trim() ?? "";

    const filter: {
      $or?: Array<{
        name?: { $regex: string; $options: string };
        code?: { $regex: string; $options: string };
        description?: {
          $regex: string;
          $options: string;
        };
      }>;
      category?: SubjectCategory;
      status?: SubjectStatus;
    } = {};

    if (search) {
      filter.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          code: {
            $regex: search,
            $options: "i",
          },
        },
        {
          description: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    if (
      categoryParam &&
      isSubjectCategory(categoryParam)
    ) {
      filter.category = categoryParam;
    }

    if (
      statusParam &&
      isSubjectStatus(statusParam)
    ) {
      filter.status = statusParam;
    }

    const subjects = await Subject.find(filter)
      .sort({
        name: 1,
      })
      .lean();

    const data = subjects.map((subject) => ({
      id: subject._id.toString(),
      name: subject.name,
      code: subject.code,
      description: subject.description ?? "",
      category: subject.category,
      status: subject.status,
      createdAt: subject.createdAt,
      updatedAt: subject.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      data,
      count: data.length,
    });
  } catch (error) {
    console.error(
      "GET /api/subjects error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch subjects.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function POST(
  request: NextRequest,
) {
  try {
    await connectDB();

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
      });

    if (existingSubject) {
      return NextResponse.json(
        {
          success: false,
          message: `Subject code "${code}" already exists.`,
        },
        {
          status: 409,
        },
      );
    }

    const subject = await Subject.create({
      name,
      code,
      description,
      category: categoryValue,
      status: statusValue,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Subject created successfully.",
        data: {
          id: subject._id.toString(),
          name: subject.name,
          code: subject.code,
          description: subject.description,
          category: subject.category,
          status: subject.status,
          createdAt: subject.createdAt,
          updatedAt: subject.updatedAt,
        },
      },
      {
        status: 201,
      },
    );
  } catch (error: unknown) {
    console.error(
      "POST /api/subjects error:",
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
        message: "Failed to create subject.",
      },
      {
        status: 500,
      },
    );
  }
}
