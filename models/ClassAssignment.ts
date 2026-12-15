import mongoose, { Document, Model, Schema } from "mongoose";

export type ClassAssignmentStatus =
  | "Active"
  | "Completed"
  | "Transferred";

export interface IClassAssignment extends Document {
  student: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  academicSession: string;
  assignedAt: Date;
  status: ClassAssignmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ClassAssignmentSchema = new Schema<IClassAssignment>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    class: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },

    academicSession: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}\/\d{4}$/,
      index: true,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["Active", "Completed", "Transferred"],
      default: "Active",
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

/**
 * A student can only have one assignment
 * for a particular academic session.
 */
ClassAssignmentSchema.index(
  {
    student: 1,
    academicSession: 1,
  },
  {
    unique: true,
  },
);

const ClassAssignment: Model<IClassAssignment> =
  mongoose.models.ClassAssignment ||
  mongoose.model<IClassAssignment>(
    "ClassAssignment",
    ClassAssignmentSchema,
  );

export default ClassAssignment;