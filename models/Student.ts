import mongoose, { Document, Model, Schema } from "mongoose";

export type StudentStatus = "Active" | "Pending" | "Inactive";

export interface IStudent extends Document {
  firstName: string;
  middleName?: string;
  lastName: string;
  fullName: string;
  dateOfBirth: Date;
  gender: "Male" | "Female";
  nationality: string;
  stateOfOrigin?: string;
  address: string;
  profileImage?: string;
  admissionNo: string;
  academicSession: string;
  className: string;
  previousSchool?: string;

  guardianName: string;
  guardianRelationship: string;
  guardianPhone: string;
  guardianEmail?: string;
  guardianAddress?: string;
  guardianPasswordHash?: string;

  emergencyName?: string;
  emergencyPhone?: string;
  emergencyRelationship?: string;

  medicalConditions?: string;
  bloodGroup?: string;
  genotype?: string;

  passwordHash: string;
  status: StudentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudent>(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    middleName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    gender: {
      type: String,
      enum: ["Male", "Female"],
      required: true,
    },
    nationality: {
      type: String,
      required: true,
      trim: true,
    },
    stateOfOrigin: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    profileImage: {
      type: String,
      default: "",
    },
    admissionNo: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    academicSession: {
      type: String,
      required: true,
      trim: true,
    },
    className: {
      type: String,
      required: true,
      trim: true,
    },
    previousSchool: {
      type: String,
      trim: true,
      default: "",
    },

    guardianName: {
      type: String,
      required: true,
      trim: true,
    },
    guardianRelationship: {
      type: String,
      required: true,
      trim: true,
    },
    guardianPhone: {
      type: String,
      required: true,
      trim: true,
    },
    guardianEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    guardianPasswordHash: {
      type: String,
      select: false,
    },
    guardianAddress: {
      type: String,
      trim: true,
      default: "",
    },

    emergencyName: {
      type: String,
      trim: true,
      default: "",
    },
    emergencyPhone: {
      type: String,
      trim: true,
      default: "",
    },
    emergencyRelationship: {
      type: String,
      trim: true,
      default: "",
    },

    medicalConditions: {
      type: String,
      trim: true,
      default: "",
    },
    bloodGroup: {
      type: String,
      trim: true,
      default: "",
    },
    genotype: {
      type: String,
      trim: true,
      default: "",
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    status: {
      type: String,
      enum: ["Active", "Pending", "Inactive"],
      default: "Active",
    },
  },
  {
    timestamps: true,
    collection: "students",
  },
);

const Student: Model<IStudent> =
  (mongoose.models.Student as Model<IStudent> | undefined) ||
  mongoose.model<IStudent>("Student", StudentSchema);

export default Student;
