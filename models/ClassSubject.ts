import mongoose, {
  Document,
  Model,
  Schema,
  Types,
} from "mongoose";

export interface IClassSubject
  extends Document {
  classId: Types.ObjectId;
  subject: Types.ObjectId;
  teacher?: Types.ObjectId;

  academicSession: string;

  periodsPerWeek: number;

  status: "Active" | "Inactive";

  createdAt: Date;
  updatedAt: Date;
}

const ClassSubjectSchema =
  new Schema<IClassSubject>(
    {
      classId: {
        type: Schema.Types.ObjectId,
        ref: "Class",
        required: true,
      },

      subject: {
        type: Schema.Types.ObjectId,
        ref: "Subject",
        required: true,
      },

      teacher: {
        type: Schema.Types.ObjectId,
        ref: "Teacher",
        default: null,
      },

      academicSession: {
        type: String,
        required: true,
        trim: true,
      },

      periodsPerWeek: {
        type: Number,
        default: 1,
        min: 1,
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

ClassSubjectSchema.index(
  {
    classId: 1,
    subject: 1,
    academicSession: 1,
  },
  {
    unique: true,
  },
);

const ClassSubject =
  (mongoose.models.ClassSubject as Model<IClassSubject>) ||
  mongoose.model<IClassSubject>(
    "ClassSubject",
    ClassSubjectSchema,
  );

export default ClassSubject;