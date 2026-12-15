
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { connectDB } from "@/lib/mongodb";

import Admin from "@/models/Admin";
import Teacher from "@/models/Teacher";
import AccountOfficer from "@/models/AccountOfficer";
import Student from "@/models/Student";

export const runtime = "nodejs";

const COOKIE_NAME = "schoolToken";

const DASHBOARDS = {
  admin: "/admin-dashboard",
  teacher: "/teacher-dashboard",
  "account-officer": "/account-officer-dashboard",
  student: "/student-dashboard",
  guardian: "/guardian-dashboard",
} as const;

type AccountRole = keyof typeof DASHBOARDS;

type LoginCandidate = {
  id: string;
  subject: string;
  fullName: string;
  role: AccountRole;
  status: string;
  passwordHash?: string | null;
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getStudentName(student: InstanceType<typeof Student>): string {
  const fullName = student.get("fullName");
  const firstName = student.get("firstName");
  const middleName = student.get("middleName");
  const lastName = student.get("lastName");

  if (typeof fullName === "string" && fullName.trim()) {
    return fullName.trim();
  }

  return [firstName, middleName, lastName]
    .filter(
      (name): name is string =>
        typeof name === "string" && name.trim().length > 0,
    )
    .join(" ") || "Student";
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { message: "Please provide your login details." },
        { status: 400 },
      );
    }

    const payload = body as Record<string, unknown>;

    const identifier = payload.identifier;
    const password = payload.password;
    const rememberMe = payload.rememberMe === true;

    if (
      typeof identifier !== "string" ||
      typeof password !== "string" ||
      !identifier.trim() ||
      !password
    ) {
      return NextResponse.json(
        { message: "Identifier and password are required." },
        { status: 400 },
      );
    }

    const cleanIdentifier = identifier.trim();
    const normalizedIdentifier = cleanIdentifier.toLowerCase();

    const identifierRegex = new RegExp(
      `^${escapeRegex(cleanIdentifier)}$`,
      "i",
    );

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.error("JWT_SECRET is missing.");

      return NextResponse.json(
        { message: "Authentication is not configured." },
        { status: 500 },
      );
    }

    // Search all account types simultaneously.
    const [
      admin,
      teacher,
      accountOfficer,
      student,
      guardianStudents,
    ] = await Promise.all([
      // ADMIN: Email
      Admin.findOne({
        email: identifierRegex,
      }).select("+passwordHash"),

      // TEACHER: Email or Employee ID
      Teacher.findOne({
        $or: [
          { email: identifierRegex },
          { employeeId: identifierRegex },
        ],
      }).select("+passwordHash"),

      // ACCOUNT OFFICER: Email or Employee ID
      AccountOfficer.findOne({
        $or: [
          { email: identifierRegex },
          { employeeId: identifierRegex },
        ],
      }).select("+passwordHash"),

      // STUDENT: Admission Number
      Student.findOne({
        admissionNo: identifierRegex,
      }).select("+passwordHash"),

      // GUARDIAN: Guardian Email
      Student.find({
        guardianEmail: identifierRegex,
      })
        .select("+guardianPasswordHash")
        .limit(100),
    ]);

    const candidates: LoginCandidate[] = [];

    // ADMIN
    if (admin) {
      candidates.push({
        id: admin._id.toString(),
        subject: admin._id.toString(),
        fullName: admin.fullName,
        role: "admin",
        status: admin.status,
        passwordHash: admin.passwordHash,
      });
    }

    // TEACHER
    if (teacher) {
      candidates.push({
        id: teacher._id.toString(),
        subject: teacher._id.toString(),
        fullName: teacher.fullName,
        role: "teacher",
        status: teacher.status,
        passwordHash: teacher.passwordHash,
      });
    }

    // ACCOUNT OFFICER
    if (accountOfficer) {
      candidates.push({
        id: accountOfficer._id.toString(),
        subject: accountOfficer._id.toString(),
        fullName: accountOfficer.fullName,
        role: "account-officer",
        status: accountOfficer.status,
        passwordHash: accountOfficer.passwordHash,
      });
    }

    // STUDENT
    if (student) {
      candidates.push({
        id: student._id.toString(),
        subject: student._id.toString(),
        fullName: getStudentName(student),
        role: "student",
        status: student.status,
        passwordHash: student.passwordHash,
      });
    }

    // GUARDIAN
    if (guardianStudents.length > 0) {
      const guardianPasswordHash = guardianStudents.find(
        (record) => record.guardianPasswordHash,
      )?.guardianPasswordHash;

      const activeChildren = guardianStudents.filter(
        (record) => record.status === "Active",
      );

      const guardianName =
        guardianStudents.find((record) => record.guardianName)
          ?.guardianName || "Guardian";

      candidates.push({
        id: normalizedIdentifier,
        subject: normalizedIdentifier,
        fullName: guardianName,
        role: "guardian",
        status: activeChildren.length > 0 ? "Active" : "Inactive",
        passwordHash: guardianPasswordHash,
      });
    }

    // No account found.
    if (candidates.length === 0) {
      return NextResponse.json(
        { message: "Invalid login credentials." },
        { status: 401 },
      );
    }

    // Prevent ambiguous identifiers.
    if (candidates.length > 1) {
      return NextResponse.json(
        {
          message:
            "This login identifier is associated with multiple accounts. Please contact the school administrator.",
        },
        { status: 409 },
      );
    }

    const account = candidates[0];

    // Check account status.
    if (account.status !== "Active") {
      return NextResponse.json(
        {
          message:
            account.role === "student" && account.status === "Pending"
              ? "Your student account is awaiting approval."
              : "Your account is inactive. Please contact the school administrator.",
        },
        { status: 403 },
      );
    }

    // Check password hash.
    if (!account.passwordHash) {
      return NextResponse.json(
        {
          message:
            "Your account has not been assigned a password. Please contact the school administrator.",
        },
        { status: 403 },
      );
    }

    // Verify password.
    const passwordMatches = await bcrypt.compare(
      password,
      account.passwordHash,
    );

    if (!passwordMatches) {
      return NextResponse.json(
        { message: "Invalid login credentials." },
        { status: 401 },
      );
    }

    // Generate JWT.
    const tokenExpiry = rememberMe ? "7d" : "1d";

    const cookieMaxAge = rememberMe
      ? 7 * 24 * 60 * 60
      : 24 * 60 * 60;

    const token = jwt.sign(
      {
        sub: account.subject,
        role: account.role,
      },
      jwtSecret,
      {
        expiresIn: tokenExpiry,
      },
    );

    // Successful login response.
    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      role: account.role,
      redirectTo: DASHBOARDS[account.role],
      user: {
        id: account.id,
        fullName: account.fullName,
        role: account.role,
      },
    });

    // HTTP-only authentication cookie.
    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: cookieMaxAge,
    });

    return response;
  } catch (error) {
    console.error("UNIFIED LOGIN ERROR:", error);

    return NextResponse.json(
      {
        message: "An unexpected error occurred during login. Please try again.",
      },
      { status: 500 },
    );
  }
}
