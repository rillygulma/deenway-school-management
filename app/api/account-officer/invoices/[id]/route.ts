import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import Invoice from "@/models/Invoice";
import Student from "@/models/Student";
import Class from "@/models/Class";
import AcademicSession from "@/models/AcademicSession";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice ID.",
        },
        { status: 400 },
      );
    }

    await connectDB();

    // Register referenced Mongoose models before populate().
    void Student;
    void Class;
    void AcademicSession;

    const invoice = await Invoice.findById(id)
      .populate({
        path: "student",
        select:
          "fullName firstName middleName lastName admissionNo guardianName guardianEmail guardianPhone className academicSession",
      })
      .populate({
        path: "class",
        select: "name section academicSession",
      })
      .populate({
        path: "academicSession",
        select: "name",
      })
      .lean();

    if (!invoice) {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice not found.",
        },
        { status: 404 },
      );
    }

    // Convert the database references into readable display values.
    const classData = invoice.class as unknown as
      | {
          _id: mongoose.Types.ObjectId;
          name?: string;
          section?: string;
          academicSession?: string;
        }
      | mongoose.Types.ObjectId
      | null;

    const sessionData = invoice.academicSession as unknown as
      | {
          _id: mongoose.Types.ObjectId;
          name?: string;
        }
      | mongoose.Types.ObjectId
      | null;

    const studentData = invoice.student as unknown as
      | {
          _id: mongoose.Types.ObjectId;
          fullName?: string;
          className?: string;
          academicSession?: string;
        }
      | null;

    const populatedClass =
      classData && typeof classData === "object" && "name" in classData
        ? classData
        : null;

    const populatedSession =
      sessionData &&
      typeof sessionData === "object" &&
      "name" in sessionData
        ? sessionData
        : null;

    const className = populatedClass
      ? `${populatedClass.name ?? ""}${
          populatedClass.section ? ` ${populatedClass.section}` : ""
        }`.trim()
      : studentData?.className ?? "Not specified";

    const academicSessionName =
      populatedSession?.name ??
      populatedClass?.academicSession ??
      studentData?.academicSession ??
      "Not specified";

    return NextResponse.json({
      success: true,
      data: {
        ...invoice,
        student: studentData
          ? {
              ...studentData,
              _id: studentData._id.toString(),
            }
          : invoice.student,
        class: populatedClass
          ? {
              _id: populatedClass._id.toString(),
              name: populatedClass.name,
              section: populatedClass.section ?? "",
              displayName: className,
              academicSession: populatedClass.academicSession,
            }
          : {
              _id:
                classData && typeof classData === "object" && "_id" in classData
                  ? classData._id.toString()
                  : String(classData ?? ""),
              name: className,
              section: "",
              displayName: className,
            },
        academicSession: populatedSession
          ? {
              _id: populatedSession._id.toString(),
              name: academicSessionName,
            }
          : {
              _id:
                sessionData &&
                typeof sessionData === "object" &&
                "_id" in sessionData
                  ? sessionData._id.toString()
                  : String(sessionData ?? ""),
              name: academicSessionName,
            },
      },
    });
  } catch (error) {
    console.error("GET invoice details error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load invoice details.",
      },
      { status: 500 },
    );
  }
}