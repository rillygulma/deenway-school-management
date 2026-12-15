import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITeacher extends Document {
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;

  email: string;
  passwordHash?: string;
  phone: string;
  gender: "Male" | "Female";
  dateOfBirth: Date;
  address: string;

  qualification: string;
  specialization: string;
  employeeId: string;

  employmentType: "Full Time" | "Part Time" | "Contract";

  subjects: string[];
  classes: string[];

  joiningDate: Date;
  status: "Active" | "Inactive";

  profileImage: string;
  profileImagePublicId: string;

  createdAt: Date;
  updatedAt: Date;
}

const TeacherSchema = new Schema<ITeacher>(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    middleName: {
      type: String,
      default: "",
      trim: true,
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

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      required: false,
      select: false,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    gender: {
      type: String,
      enum: ["Male", "Female"],
      required: true,
    },

    dateOfBirth: {
      type: Date,
      required: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    qualification: {
      type: String,
      required: true,
      trim: true,
    },

    specialization: {
      type: String,
      default: "",
      trim: true,
    },

    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    employmentType: {
      type: String,
      enum: ["Full Time", "Part Time", "Contract"],
      required: true,
    },

    subjects: {
      type: [String],
      default: [],
    },

    classes: {
      type: [String],
      default: [],
    },

    joiningDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    profileImage: {
      type: String,
      default: "",
    },

    profileImagePublicId: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

const Teacher =
  (mongoose.models.Teacher as Model<ITeacher>) ||
  mongoose.model<ITeacher>("Teacher", TeacherSchema);

export default Teacher;
