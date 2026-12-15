import mongoose, {
  Document,
  Model,
  Schema,
} from "mongoose";

export type SubjectCategory =
  | "Core"
  | "Elective"
  | "Religious"
  | "Other";

export type SubjectStatus =
  | "Active"
  | "Inactive";

export interface ISubject extends Document {
  name: string;
  code: string;
  description: string;
  category: SubjectCategory;
  status: SubjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

const SubjectSchema = new Schema<ISubject>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: String,
      enum: [
        "Core",
        "Elective",
        "Religious",
        "Other",
      ],
      default: "Core",
    },

    status: {
      type: String,
      enum: [
        "Active",
        "Inactive",
      ],
      default: "Active",
    },
  },
  {
    timestamps: true,
  },
);

SubjectSchema.index({
  name: 1,
});

SubjectSchema.index({
  code: 1,
});

SubjectSchema.index({
  category: 1,
});

SubjectSchema.index({
  status: 1,
});

const Subject =
  (mongoose.models.Subject as Model<ISubject>) ||
  mongoose.model<ISubject>(
    "Subject",
    SubjectSchema,
  );

export default Subject;
