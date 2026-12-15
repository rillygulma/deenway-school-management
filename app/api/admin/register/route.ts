import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import Admin from "@/models/Admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const {
      fullName,
      email,
      phoneNo,
      password,
      registrationKey,
    } = await request.json();

    // Validate registration secret
    const adminSecret = process.env.ADMIN_REGISTRATION_SECRET;

    if (!adminSecret) {
      return NextResponse.json(
        { message: "Admin registration is not configured." },
        { status: 500 },
      );
    }

    if (
      !registrationKey ||
      registrationKey !== adminSecret
    ) {
      return NextResponse.json(
        { message: "Invalid admin registration key." },
        { status: 403 },
      );
    }

    // Validate required fields
    if (!fullName || !email || !password) {
      return NextResponse.json(
        { message: "Full name, email and password are required." },
        { status: 400 },
      );
    }

    const cleanName = String(fullName).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    if (cleanName.length < 3 || cleanName.length > 100) {
      return NextResponse.json(
        { message: "Full name must be between 3 and 100 characters." },
        { status: 400 },
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { message: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    if (String(password).length < 8) {
      return NextResponse.json(
        { message: "Password must contain at least 8 characters." },
        { status: 400 },
      );
    }

    // Check whether admin already exists
    const existingAdmin = await Admin.findOne({
      email: cleanEmail,
    });

    if (existingAdmin) {
      return NextResponse.json(
        { message: "An admin account with this email already exists." },
        { status: 409 },
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(
      String(password),
      12,
    );

    // Create admin
    const admin = await Admin.create({
      fullName: cleanName,
      email: cleanEmail,
      phoneNo: phoneNo ? String(phoneNo).trim() : "",
      passwordHash,
      role: "admin",
      status: "Active",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Admin account registered successfully.",
        admin: {
          id: admin._id.toString(),
          fullName: admin.fullName,
          email: admin.email,
          phoneNo: admin.phoneNo,
          role: admin.role,
          status: admin.status,
          createdAt: admin.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("ADMIN REGISTRATION ERROR:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { message: "This email is already registered." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { message: "Something went wrong during admin registration." },
      { status: 500 },
    );
  }
}