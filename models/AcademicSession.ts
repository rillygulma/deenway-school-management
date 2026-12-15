import mongoose, {
  Document,
  Model,
  Schema,
} from "mongoose";

export interface IAcademicSession
  extends Document {
  name: string;
  startDate: Date;
  endDate: Date;
  status: "Active" | "Inactive" | "Completed";
  isCurrent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AcademicSessionSchema =
  new Schema<IAcademicSession>(
    {
      name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
      },

      startDate: {
        type: Date,
        required: true,
      },

      endDate: {
        type: Date,
        required: true,
      },

      status: {
        type: String,
        enum: [
          "Active",
          "Inactive",
          "Completed",
        ],
        default: "Active",
      },

      isCurrent: {
        type: Boolean,
        default: false,
      },
    },
    {
      timestamps: true,
    },
  );

const AcademicSession =
  (mongoose.models.AcademicSession as Model<IAcademicSession>) ||
  mongoose.model<IAcademicSession>(
    "AcademicSession",
    AcademicSessionSchema,
  );

export default AcademicSession;