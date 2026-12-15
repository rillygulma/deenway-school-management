import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";

import Student from "@/models/Student";
import Invoice from "@/models/Invoice";
import Payment from "@/models/Payment";
import Receipt from "@/models/Receipt";

export const runtime = "nodejs";

/**
 * GET
 * /api/student/payments?admissionNo=DWS-2026-001
 *
 * Returns the logged-in student's:
 * - student information
 * - invoices
 * - payment history
 * - receipts
 * - payment summary
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const admissionNo = searchParams
      .get("admissionNo")
      ?.trim();

    if (!admissionNo) {
      return NextResponse.json(
        {
          success: false,
          message: "Student admission number is required.",
        },
        { status: 400 },
      );
    }

    const student = await Student.findOne({
      admissionNo,
    })
      .select(
        [
          "firstName",
          "middleName",
          "lastName",
          "fullName",
          "admissionNo",
          "profileImage",
          "academicSession",
          "className",
          "status",
          "guardianName",
          "guardianPhone",
        ].join(" "),
      )
      .lean();

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "Student record was not found.",
        },
        { status: 404 },
      );
    }

    if (student.status !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Your student account is not currently active.",
        },
        { status: 403 },
      );
    }

    const studentId = student._id;

    const [invoices, payments, receipts] =
      await Promise.all([
        Invoice.find({
          student: studentId,
        })
          .populate(
            "academicSession",
            "name",
          )
          .populate(
            "class",
            "name",
          )
          .sort({
            createdAt: -1,
          })
          .lean(),

        Payment.find({
          student: studentId,
        })
          .populate(
            "invoice",
            "invoiceNumber totalAmount amountPaid balance status term",
          )
          .populate(
            "receivedBy",
            "fullName email",
          )
          .sort({
            paymentDate: -1,
          })
          .lean(),

        Receipt.find({
          student: studentId,
        })
          .populate(
            "payment",
            "paymentReference amount paymentDate paymentMethod",
          )
          .sort({
            issuedDate: -1,
          })
          .lean(),
      ]);

    const activeInvoices = invoices.filter(
      (invoice) =>
        invoice.status !== "Cancelled",
    );

    const totalInvoiced = activeInvoices.reduce(
      (sum, invoice) =>
        sum + Number(invoice.totalAmount || 0),
      0,
    );

    const totalPaid = activeInvoices.reduce(
      (sum, invoice) =>
        sum + Number(invoice.amountPaid || 0),
      0,
    );

    const outstandingBalance =
      activeInvoices.reduce(
        (sum, invoice) =>
          sum + Number(invoice.balance || 0),
        0,
      );

    const successfulPayments =
      payments.filter(
        (payment) =>
          payment.status === "Successful",
      );

    const paymentHistoryTotal =
      successfulPayments.reduce(
        (sum, payment) =>
          sum + Number(payment.amount || 0),
        0,
      );

    const paymentStatus =
      outstandingBalance <= 0 && totalInvoiced > 0
        ? "Paid"
        : totalPaid > 0
          ? "Partially Paid"
          : "Unpaid";

    return NextResponse.json(
      {
        success: true,

        data: {
          student: {
            id: String(student._id),
            firstName: student.firstName,
            middleName:
              student.middleName || "",
            lastName: student.lastName,

            fullName:
              student.fullName ||
              [
                student.firstName,
                student.middleName,
                student.lastName,
              ]
                .filter(Boolean)
                .join(" "),

            admissionNo:
              student.admissionNo,

            profileImage:
              student.profileImage || "",

            academicSession:
              student.academicSession,

            className:
              student.className,

            guardianName:
              student.guardianName,

            guardianPhone:
              student.guardianPhone,

            status: student.status,
          },

          summary: {
            totalInvoiced,
            totalPaid,
            outstandingBalance,
            paymentHistoryTotal,
            invoiceCount:
              activeInvoices.length,
            paymentCount:
              successfulPayments.length,
            paymentStatus,
          },

          invoices,

          payments,

          receipts,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "STUDENT PAYMENTS API ERROR:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Failed to load student payment information.",
      },
      { status: 500 },
    );
  }
}