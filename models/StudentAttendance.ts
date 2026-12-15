import mongoose, { Document, Model, Schema } from "mongoose";

export type AttendanceStatus =
  | "Present"
  | "Absent"
  | "Late"
  | "Excused";

export interface IStudentAttendance extends Document {
  student: mongoose.Types.ObjectId;
  classId: mongoose.Types.ObjectId;
  academicSession: string;
  date: Date;
  status: AttendanceStatus;
  checkInTime?: string;
  remarks?: string;
  markedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const StudentAttendanceSchema =
  new Schema<IStudentAttendance>(
    {
      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
      },
      classId: {
        type: Schema.Types.ObjectId,
        ref: "Class",
        required: true,
      },
      academicSession: {
        type: String,
        required: true,
        trim: true,
      },
      date: {
        type: Date,
        required: true,
      },
      status: {
        type: String,
        enum: ["Present", "Absent", "Late", "Excused"],
        required: true,
        default: "Present",
      },
      checkInTime: {
        type: String,
        default: "",
      },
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

StudentAttendanceSchema.index(
  { student: 1, classId: 1, academicSession: 1, date: 1 },
  { unique: true },
);

const StudentAttendance: Model<IStudentAttendance> =
  mongoose.models.StudentAttendance ??
  mongoose.model<IStudentAttendance>(
    "StudentAttendance",
    StudentAttendanceSchema,
  );

export default StudentAttendance;
