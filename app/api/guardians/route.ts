
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Student from "@/models/Student";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const search = request.nextUrl.searchParams
      .get("search")
      ?.trim();

    if (!search || search.length < 2) {
      return NextResponse.json({
        success: true,
        count: 0,
        data: [],
      });
    }

    // Escape special regex characters in user input.
    const escaped = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    );

    const phoneSearch = normalizePhone(search);

    const students = await Student.find({
      $or: [
        { guardianName: { $regex: escaped, $options: "i" } },
        { guardianPhone: { $regex: escaped, $options: "i" } },
        { firstName: { $regex: escaped, $options: "i" } },
        { middleName: { $regex: escaped, $options: "i" } },
        { lastName: { $regex: escaped, $options: "i" } },
        { fullName: { $regex: escaped, $options: "i" } },
      ],
    })
      .select(
        "firstName middleName lastName fullName admissionNo className academicSession status guardianName guardianRelationship guardianPhone guardianEmail guardianAddress"
      )
      .sort({ guardianName: 1 })
      .limit(100)
      .lean();

    type GuardianStudent = (typeof students)[number];

    const guardians = new Map<
      string,
      {
        guardianName: string;
        guardianPhone: string;
        guardianRelationship: string;
        guardianEmail: string;
        guardianAddress: string;
        students: {
          id: string;
          fullName: string;
          admissionNo: string;
          className: string;
          academicSession: string;
          status: string;
        }[];
      }
    >();

    for (const student of students as GuardianStudent[]) {
      const phone = String(student.guardianPhone ?? "");
      const name = String(student.guardianName ?? "");

      // Prefer the phone number as the guardian's identity.
      // Fall back to the guardian name if no phone exists.
      const key = normalizePhone(phone)
        ? `phone:${normalizePhone(phone)}`
        : `name:${name.trim().toLowerCase()}`;

      let guardian = guardians.get(key);

      if (!guardian) {
        guardian = {
          guardianName: name,
          guardianPhone: phone,
          guardianRelationship: String(
            student.guardianRelationship ?? "",
          ),
          guardianEmail: String(student.guardianEmail ?? ""),
          guardianAddress: String(student.guardianAddress ?? ""),
          students: [],
        };

        guardians.set(key, guardian);
      }

      guardian.students.push({
        id: String(student._id),
        fullName:
          student.fullName ||
          [
            student.firstName,
            student.middleName,
            student.lastName,
          ]
            .filter(Boolean)
            .join(" "),
        admissionNo: String(student.admissionNo ?? ""),
        className: String(student.className ?? ""),
        academicSession: String(student.academicSession ?? ""),
        status: String(student.status ?? ""),
      });
    }

    const data = Array.from(guardians.values());

    // Prefer actual phone matches when the search looks numeric.
    if (phoneSearch && /^\+?[\d\s()-]+$/.test(search)) {
      data.sort((a, b) => {
        const aMatch = normalizePhone(a.guardianPhone).includes(
          phoneSearch,
        );
        const bMatch = normalizePhone(b.guardianPhone).includes(
          phoneSearch,
        );

        return Number(bMatch) - Number(aMatch);
      });
    }

    return NextResponse.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("GET GUARDIANS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to search guardians.",
      },
      { status: 500 },
    );
  }
}
