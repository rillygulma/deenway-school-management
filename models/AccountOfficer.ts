
import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAccountOfficer extends Document {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  employeeId: string;
  passwordHash: string;
  role: "account-officer";
  status: "Active" | "Inactive";
  createdAt: Date;
  updatedAt: Date;
}

const AccountOfficerSchema = new Schema<IAccountOfficer>(
  {
    firstName: {
      type: String,
      required: true,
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
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["account-officer"],
      default: "account-officer",
      immutable: true,
    },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const AccountOfficer: Model<IAccountOfficer> =
  mongoose.models.AccountOfficer ||
  mongoose.model<IAccountOfficer>(
    "AccountOfficer",
    AccountOfficerSchema,
  );

export default AccountOfficer;
