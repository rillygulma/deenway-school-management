import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Invoice from "@/models/Invoice";
import Student from "@/models/Student";

export const runtime = "nodejs";
export async function GET() {
  try {
    await connectDB();
    const start = new Date(); start.setHours(0, 0, 0, 0); const end = new Date(start); end.setDate(end.getDate() + 1);
    const [totalCollections, today, invoiceAgg, paidStudents, activeStudents, recentPayments, paymentMethods, classOutstanding] = await Promise.all([
      Payment.aggregate([{ $match: { status: "Successful" } }, { $group: { _id: null, amount: { $sum: "$amount" }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $match: { status: "Successful", paymentDate: { $gte: start, $lt: end } } }, { $group: { _id: null, amount: { $sum: "$amount" }, count: { $sum: 1 } } }]),
      Invoice.aggregate([{ $match: { status: { $in: ["Unpaid", "Partially Paid", "Overdue"] } } }, { $group: { _id: null, balance: { $sum: "$balance" }, count: { $sum: 1 } } }]),
      Invoice.distinct("student", { status: "Paid" }), Student.countDocuments({ status: "Active" }),
      Payment.find({ status: "Successful" }).populate("student", "fullName admissionNo className").populate("invoice", "invoiceNumber").sort({ paymentDate: -1 }).limit(8).lean(),
      Payment.aggregate([{ $match: { status: "Successful" } }, { $group: { _id: "$paymentMethod", amount: { $sum: "$amount" }, count: { $sum: 1 } } }, { $sort: { amount: -1 } }]),
      Invoice.aggregate([{ $match: { status: { $in: ["Unpaid", "Partially Paid", "Overdue"] } } }, { $group: { _id: "$class", balance: { $sum: "$balance" }, students: { $addToSet: "$student" } } }, { $lookup: { from: "classes", localField: "_id", foreignField: "_id", as: "classInfo" } }, { $unwind: { path: "$classInfo", preserveNullAndEmptyArrays: true } }, { $project: { classId: "$_id", className: { $ifNull: ["$classInfo.name", { $ifNull: ["$classInfo.className", "Unassigned class"] }] }, balance: 1, studentCount: { $size: "$students" } } }, { $sort: { balance: -1 } }]),
    ]);
    const collections = totalCollections[0] || { amount: 0, count: 0 }; const todays = today[0] || { amount: 0, count: 0 }; const outstanding = invoiceAgg[0] || { balance: 0, count: 0 };
    return NextResponse.json({ success: true, data: { stats: { totalCollections: collections.amount, successfulPayments: collections.count, todayCollection: todays.amount, todayPayments: todays.count, outstandingBalance: outstanding.balance, outstandingInvoices: outstanding.count, paidStudents: paidStudents.length, activeStudents }, recentPayments, paymentMethods, classOutstanding } });
  } catch (error) { console.error(error); return NextResponse.json({ success: false, message: "Unable to load finance dashboard." }, { status: 500 }); }
}
