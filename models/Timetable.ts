import mongoose, {
  Document,
  Model,
  Schema,
  Types,
} from "mongoose";

export type TimetableDay =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export interface ITimetableEntry {
  _id?: Types.ObjectId;
  day: TimetableDay;
  period: number;
  subject: Types.ObjectId;
  teacher: Types.ObjectId;
  startTime: string;
  endTime: string;
  venue: string;
}

export interface ITimetable extends Document {
  class: Types.ObjectId;
  academicSession: string;
  entries: ITimetableEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const TimetableEntrySchema = new Schema<ITimetableEntry>(
  {
    day: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      required: true,
    },

    period: {
      type: Number,
      required: true,
      min: 1,
    },

    subject: {
      type: Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },

    teacher: {
      type: Schema.Types.ObjectId,
      ref: "Teacher",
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
      trim: true,
      default: "",
    },
  },
  {
    _id: true,
  },
);

const TimetableSchema = new Schema<ITimetable>(
  {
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

    entries: {
      type: [TimetableEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

// One timetable per class per academic session.
TimetableSchema.index(
  {
    class: 1,
    academicSession: 1,
  },
  {
    unique: true,
  },
);

const Timetable: Model<ITimetable> =
  mongoose.models.Timetable ||
  mongoose.model<ITimetable>(
    "Timetable",
    TimetableSchema,
  );

export default Timetable;