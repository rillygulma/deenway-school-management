import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Invoice from "@/models/Invoice";

export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const rawYear = Number(
      new URL(req.url).searchParams.get("year") || new Date().getFullYear(),
    );
    if (!Number.isInteger(rawYear) || rawYear < 2000 || rawYear > 2100)
      return NextResponse.json(
        { success: false, message: "Invalid year." },
        { status: 400 },
      );
    const from = new Date(rawYear, 0, 1);
    const to = new Date(rawYear + 1, 0, 1);
    const [monthly, methods, invoices] = await Promise.all([
      Payment.aggregate([
        {
          $match: {
            status: "Successful",
            paymentDate: { $gte: from, $lt: to },
          },
        },
        {
          $group: {
            _id: { month: { $month: "$paymentDate" } },
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.month": 1 } },
      ]),
      Payment.aggregate([
        {
          $match: {
            status: "Successful",
            paymentDate: { $gte: from, $lt: to },
          },
        },
        {
          $group: {
            _id: "$paymentMethod",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Invoice.aggregate([
        {
          $group: {
            _id: "$status",
            totalAmount: { $sum: "$totalAmount" },
            amountPaid: { $sum: "$amountPaid" },
            balance: { $sum: "$balance" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);
    const monthlyMap = new Map(monthly.map((m) => [m._id.month, m]));
    const monthlyReport = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      total: monthlyMap.get(i + 1)?.total || 0,
      count: monthlyMap.get(i + 1)?.count || 0,
    }));
    return NextResponse.json({
      success: true,
      data: {
        year: rawYear,
        monthly: monthlyReport,
        paymentMethods: methods,
        invoices,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Unable to generate report." },
      { status: 500 },
    );
  }
}
