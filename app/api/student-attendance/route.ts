
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import StudentAttendance from "@/models/StudentAttendance";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const params = request.nextUrl.searchParams;
    const date = params.get("date");
    const classId = params.get("classId");
    const studentId = params.get("studentId");
    const academicSession = params.get("academicSession");

    const filter: Record<string, unknown> = {};

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json(
          { message: "Invalid date format" },
          { status: 400 },
        );
      }

      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 1);

      filter.date = { $gte: start, $lt: end };
    }

    if (classId) filter.classId = classId;
    if (studentId) filter.student = studentId;

    if (academicSession) {
      filter.academicSession = academicSession;
    }

    const attendance = await StudentAttendance.find(filter)
      .populate("student", "firstName middleName lastName fullName admissionNo")
      .populate("classId", "name section academicSession")
      .sort({ date: -1, createdAt: -1 })
      .limit(1000)
      .lean();

    return NextResponse.json({
      attendance,
      count: attendance.length,
    });
  } catch (error) {
    console.error("Student attendance fetch error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve student attendance" },
      { status: 500 },
    );
  }
}
