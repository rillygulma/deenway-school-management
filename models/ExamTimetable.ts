import mongoose, {
  Document,
  Model,
  Schema,
  Types,
} from "mongoose";

export type ExaminationStatus =
  | "Scheduled"
  | "Completed"
  | "Cancelled";

export interface IExamTimetable extends Document {
  classId: Types.ObjectId;
  academicSessionId: string;
  subjectId: Types.ObjectId;
  date: Date;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExaminationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ExamTimetableSchema = new Schema<IExamTimetable>(
  {
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },

    academicSessionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    subjectId: {
      type: Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
      trim: true,
    },

    endTime: {
      type: String,
      required: true,
      trim: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled"],
      default: "Scheduled",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Prevent duplicate subject examinations for the same
// class, session and date.
ExamTimetableSchema.index(
  {
    classId: 1,
    academicSessionId: 1,
    date: 1,
    subjectId: 1,
  },
  {
    unique: true,
  },
);

const ExamTimetable: Model<IExamTimetable> =
  mongoose.models.ExamTimetable ||
  mongoose.model<IExamTimetable>(
    "ExamTimetable",
    ExamTimetableSchema,
  );

export default ExamTimetable;