import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type ComplaintCategory =
  | "Academic"
  | "Fees & Payments"
  | "Staff"
  | "Facilities"
  | "Safety"
  | "Transportation"
  | "Other";

export type ComplaintStatus =
  | "Submitted"
  | "Under Review"
  | "In Progress"
  | "Resolved"
  | "Closed";

export type ComplaintPriority = "Low" | "Normal" | "High" | "Urgent";

export interface IComplaint extends Document {
  complaintNo: string;
  guardian: Types.ObjectId;
  guardianName: string;
  guardianEmail?: string;
  guardianPhone?: string;
  student?: Types.ObjectId;
  studentName?: string;
  subject: string;
  category: ComplaintCategory;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  adminResponse?: string;
  respondedBy?: Types.ObjectId;
  respondedAt?: Date;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ComplaintSchema = new Schema<IComplaint>(
  {
    complaintNo: { type: String, unique: true, index: true },
    guardian: { type: Schema.Types.ObjectId, ref: "Guardian", required: true, index: true },
    guardianName: { type: String, required: true, trim: true },
    guardianEmail: { type: String, trim: true, lowercase: true },
    guardianPhone: { type: String, trim: true },
    student: { type: Schema.Types.ObjectId, ref: "Student" },
    studentName: { type: String, trim: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    category: {
      type: String,
      enum: ["Academic", "Fees & Payments", "Staff", "Facilities", "Safety", "Transportation", "Other"],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    priority: { type: String, enum: ["Low", "Normal", "High", "Urgent"], default: "Normal" },
    status: {
      type: String,
      enum: ["Submitted", "Under Review", "In Progress", "Resolved", "Closed"],
      default: "Submitted",
      index: true,
    },
    adminResponse: { type: String, trim: true, maxlength: 5000 },
    respondedBy: { type: Schema.Types.ObjectId, ref: "User" },
    respondedAt: Date,
    resolvedAt: Date,
  },
  { timestamps: true }
);

ComplaintSchema.index({ createdAt: -1 });
ComplaintSchema.index({ complaintNo: 1, guardian: 1 });

ComplaintSchema.pre("validate", function (next) {
  if (!this.complaintNo) {
    const date = new Date();
    const year = date.getFullYear();
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    this.complaintNo = `DWS-CMP-${year}-${suffix}`;
  }
  next();
});

const Complaint: Model<IComplaint> =
  mongoose.models.Complaint ||
  mongoose.model<IComplaint>("Complaint", ComplaintSchema);

export default Complaint;
