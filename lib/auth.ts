
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt, { JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";

import Admin from "@/models/Admin";
import Teacher from "@/models/Teacher";
import AccountOfficer from "@/models/AccountOfficer";
import Student from "@/models/Student";

const COOKIE_NAME = "schoolToken";

export type AccountRole =
  | "admin"
  | "teacher"
  | "account-officer"
  | "guardian";

const DASHBOARDS: Record<AccountRole, string> = {
  admin: "/admin-dashboard",
  teacher: "/teacher-dashboard",
  "account-officer": "/account-officer-dashboard",
  guardian: "/guardian-dashboard",
};

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  role: AccountRole;
  email?: string;
  children?: {
    id: string;
    fullName: string;
    admissionNo: string;
    className: string;
  }[];
}

interface AuthToken extends JwtPayload {
  sub: string;
  role: AccountRole;
}

function isAccountRole(value: unknown): value is AccountRole {
  return (
    value === "admin" ||
    value === "teacher" ||
    value === "account-officer" ||
    value === "guardian"
  );
}

/**
 * Get the currently authenticated user.
 * Verifies JWT and checks the account against MongoDB.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();

    const token = cookieStore.get(COOKIE_NAME)?.value;
    const jwtSecret = process.env.JWT_SECRET;

    if (!token || !jwtSecret) {
      return null;
    }

    const decoded = jwt.verify(token, jwtSecret);

    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      !isAccountRole(decoded.role)
    ) {
      return null;
    }

    const payload = decoded as AuthToken;

    await connectDB();

    // =========================================
    // GUARDIAN AUTHENTICATION
    // =========================================

    if (payload.role === "guardian") {
      const guardianEmail = payload.sub.toLowerCase();

      // Find all active students belonging to this guardian.
      const children = await Student.find({
        guardianEmail,
        status: "Active",
      })
        .select(
          "_id fullName admissionNo className guardianName",
        )
        .lean();

      if (children.length === 0) {
        return null;
      }

      return {
        id: guardianEmail,
        fullName: children[0].guardianName || "Guardian",
        role: "guardian",
        email: guardianEmail,

        children: children.map((child) => ({
          id: child._id.toString(),
          fullName: child.fullName,
          admissionNo: child.admissionNo,
          className: child.className,
        })),
      };
    }

    // =========================================
    // ADMIN AUTHENTICATION
    // =========================================

    if (payload.role === "admin") {
      if (!mongoose.isValidObjectId(payload.sub)) {
        return null;
      }

      const admin = await Admin.findById(payload.sub)
        .select("fullName email status")
        .lean();

      if (!admin || admin.status !== "Active") {
        return null;
      }

      return {
        id: admin._id.toString(),
        fullName: admin.fullName,
        email: admin.email,
        role: "admin",
      };
    }

    // =========================================
    // TEACHER AUTHENTICATION
    // =========================================

    if (payload.role === "teacher") {
      if (!mongoose.isValidObjectId(payload.sub)) {
        return null;
      }

      const teacher = await Teacher.findById(payload.sub)
        .select("fullName email status")
        .lean();

      if (!teacher || teacher.status !== "Active") {
        return null;
      }

      return {
        id: teacher._id.toString(),
        fullName: teacher.fullName,
        email: teacher.email,
        role: "teacher",
      };
    }

    // =========================================
    // ACCOUNT OFFICER AUTHENTICATION
    // =========================================

    if (payload.role === "account-officer") {
      if (!mongoose.isValidObjectId(payload.sub)) {
        return null;
      }

      const accountOfficer = await AccountOfficer.findById(
        payload.sub,
      )
        .select("fullName email status")
        .lean();

      if (!accountOfficer || accountOfficer.status !== "Active") {
        return null;
      }

      return {
        id: accountOfficer._id.toString(),
        fullName: accountOfficer.fullName,
        email: accountOfficer.email,
        role: "account-officer",
      };
    }

    return null;
  } catch (error) {
    console.error("GET AUTHENTICATED USER ERROR:", error);
    return null;
  }
}

/**
 * Require authentication.
 * Redirect unauthenticated users to login.
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

/**
 * Require a specific role.
 * Redirect users attempting to access another role's dashboard.
 */
/**
 * Require a specific role.
 * Admin has access to all account-officer pages.
 */
export async function requireRole(
  allowedRoles: AccountRole[],
): Promise<AuthenticatedUser> {
  const user = await requireAuth();

  // Admin can access the account officer dashboard too.
  const hasAccess =
    allowedRoles.includes(user.role) ||
    (user.role === "admin" &&
      allowedRoles.includes("account-officer"));

  if (!hasAccess) {
    redirect(DASHBOARDS[user.role]);
  }

  return user;
}