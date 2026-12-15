
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import StaffAttendance from "@/models/StaffAttendance";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const params = request.nextUrl.searchParams;
    const date = params.get("date");
    const staffId = params.get("staffId");

    const filter: Record<string, unknown> = {};

    if (staffId) filter.staff = staffId;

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

    const attendance = await StaffAttendance.find(filter)
      .populate("staff", "firstName middleName lastName fullName email")
      .sort({ date: -1 })
      .limit(1000)
      .lean();

    return NextResponse.json({
      attendance,
      count: attendance.length,
    });
  } catch (error) {
    console.error("Staff attendance fetch error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve staff attendance" },
      { status: 500 },
    );
  }
}
