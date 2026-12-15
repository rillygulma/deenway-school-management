import mongoose, {
  Document,
  Model,
  Schema,
} from "mongoose";

export type PaymentMethod =
  | "Cash"
  | "POS"
  | "Bank Transfer"
  | "Online Payment";

export type PaymentStatus =
  | "Pending"
  | "Successful"
  | "Failed"
  | "Reversed";

export interface IPayment extends Document {
  paymentReference: string;

  student: mongoose.Types.ObjectId;

  invoice?: mongoose.Types.ObjectId;

  academicSession: mongoose.Types.ObjectId;

  amount: number;

  paymentMethod: PaymentMethod;

  description?: string;

  transactionReference?: string;

  paymentDate: Date;

  status: PaymentStatus;

  receivedBy?: mongoose.Types.ObjectId;

  notes?: string;

  createdAt: Date;

  updatedAt: Date;
}

const PaymentSchema =
  new Schema<IPayment>(
    {
      paymentReference: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
      },

      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
        index: true,
      },

      invoice: {
        type: Schema.Types.ObjectId,
        ref: "Invoice",
        index: true,
      },

      academicSession: {
        type: Schema.Types.ObjectId,
        ref: "AcademicSession",
        required: true,
        index: true,
      },

      amount: {
        type: Number,
        required: true,
        min: 1,
      },

      paymentMethod: {
        type: String,
        enum: [
          "Cash",
          "POS",
          "Bank Transfer",
          "Online Payment",
        ],
        required: true,
      },

      description: {
        type: String,
        trim: true,
      },

      transactionReference: {
        type: String,
        trim: true,
      },

      paymentDate: {
        type: Date,
        required: true,
        default: Date.now,
        index: true,
      },

      status: {
        type: String,
        enum: [
          "Pending",
          "Successful",
          "Failed",
          "Reversed",
        ],
        default: "Successful",
        index: true,
      },

      receivedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },

      notes: {
        type: String,
        trim: true,
      },
    },
    {
      timestamps: true,
    },
  );

/*
 * Useful indexes
 */

PaymentSchema.index({
  student: 1,
  paymentDate: -1,
});

PaymentSchema.index({
  invoice: 1,
  paymentDate: -1,
});

PaymentSchema.index({
  academicSession: 1,
  status: 1,
});

PaymentSchema.index({
  paymentMethod: 1,
  paymentDate: -1,
});

const Payment: Model<IPayment> =
  mongoose.models.Payment ||
  mongoose.model<IPayment>(
    "Payment",
    PaymentSchema,
  );

export default Payment;