import mongoose, {
  Document,
  Model,
  Schema,
} from "mongoose";

export type ReceiptPaymentMethod =
  | "Cash"
  | "POS"
  | "Bank Transfer"
  | "Online Payment";

export interface IReceipt extends Document {
  receiptNumber: string;

  payment: mongoose.Types.ObjectId;

  student: mongoose.Types.ObjectId;

  amount: number;

  paymentMethod: ReceiptPaymentMethod;

  description?: string;

  issuedDate: Date;

  issuedBy?: mongoose.Types.ObjectId;

  notes?: string;

  createdAt: Date;

  updatedAt: Date;
}

const ReceiptSchema =
  new Schema<IReceipt>(
    {
      receiptNumber: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
      },

      payment: {
        type: Schema.Types.ObjectId,
        ref: "Payment",
        required: true,
        unique: true,
        index: true,
      },

      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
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

      issuedDate: {
        type: Date,
        required: true,
        default: Date.now,
        index: true,
      },

      issuedBy: {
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

ReceiptSchema.index({
  student: 1,
  issuedDate: -1,
});

ReceiptSchema.index({
  payment: 1,
});

const Receipt: Model<IReceipt> =
  mongoose.models.Receipt ||
  mongoose.model<IReceipt>(
    "Receipt",
    ReceiptSchema,
  );

export default Receipt;