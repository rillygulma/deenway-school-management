
import mongoose, { Document, Model, Schema } from "mongoose";

export type StaffAttendanceStatus =
  | "Present"
  | "Absent"
  | "Late"
  | "On Leave";

export interface IStaffAttendance extends Document {
  staff: mongoose.Types.ObjectId;
  date: Date;
  status: StaffAttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  remarks?: string;
  markedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const StaffAttendanceSchema =
  new Schema<IStaffAttendance>(
    {
      staff: {
        type: Schema.Types.ObjectId,
        ref: "Teacher",
        required: true,
      },
      date: {
        type: Date,
        required: true,
      },
      status: {
        type: String,
        enum: ["Present", "Absent", "Late", "On Leave"],
        default: "Present",
        required: true,
      },
      checkInTime: { type: String, default: "" },
      checkOutTime: { type: String, default: "" },
      remarks: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },
      markedBy: {
        type: Schema.Types.ObjectId,
        ref: "Teacher",
      },
    },
    { timestamps: true },
  );

StaffAttendanceSchema.index(
  { staff: 1, date: 1 },
  { unique: true },
);

const StaffAttendance: Model<IStaffAttendance> =
  mongoose.models.StaffAttendance ??
  mongoose.model<IStaffAttendance>(
    "StaffAttendance",
    StaffAttendanceSchema,
  );

export default StaffAttendance;
