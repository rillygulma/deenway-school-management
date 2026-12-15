import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import FeeStructure from "@/models/FeeStructure";

export const runtime = "nodejs";
const schema = z.object({
  name: z.string().trim().min(2),
  academicSession: z.string().refine(mongoose.isValidObjectId),
  class: z.string().refine(mongoose.isValidObjectId),
  term: z.enum(["First Term", "Second Term", "Third Term"]),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        description: z.string().trim().optional(),
        amount: z.coerce.number().min(0),
        isRequired: z.boolean().default(true),
      }),
    )
    .min(1),
  status: z.enum(["Active", "Inactive"]).default("Active"),
  createdBy: z
    .string()
    .optional()
    .refine((v) => !v || mongoose.isValidObjectId(v)),
});
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const p = new URL(req.url).searchParams;
    const filter: Record<string, unknown> = {};
    for (const key of ["academicSession", "class"] as const) {
      const v = p.get(key);
      if (v && mongoose.isValidObjectId(v)) filter[key] = v;
    }
    const status = p.get("status");
    if (status && ["Active", "Inactive"].includes(status))
      filter.status = status;
    const data = await FeeStructure.find(filter)
      .populate("academicSession", "name")
      .populate("class", "name className")
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Unable to load fee structures." },
      { status: 500 },
    );
  }
}
export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success)
      return NextResponse.json(
        {
          success: false,
          message: "Invalid fee structure.",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    await connectDB();
    const input = parsed.data;
    const totalAmount = input.items.reduce((sum, item) => sum + item.amount, 0);
    const data = await FeeStructure.create({ ...input, totalAmount });
    return NextResponse.json(
      { success: true, message: "Fee structure created.", data },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Unable to create fee structure." },
      { status: 500 },
    );
  }
}
