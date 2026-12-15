import mongoose, { Document, Model, Schema } from "mongoose";

export type ClassStatus = "Active" | "Inactive";

export interface IClass extends Document {
  name: string;
  section?: string;
  academicSession: string;
  classTeacher?: string;
  capacity: number;
  status: ClassStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ClassSchema = new Schema<IClass>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    section: {
      type: String,
      trim: true,
      default: "",
    },

    academicSession: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}\/\d{4}$/,
    },

    classTeacher: {
      type: String,
      trim: true,
      default: "",
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
      default: 40,
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate class + section + academic session
ClassSchema.index(
  {
    name: 1,
    section: 1,
    academicSession: 1,
  },
  {
    unique: true,
  }
);

const Class: Model<IClass> =
  mongoose.models.Class ||
  mongoose.model<IClass>("Class", ClassSchema);

export default Class;