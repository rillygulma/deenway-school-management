import mongoose, {
  Document,
  Model,
  Schema,
} from "mongoose";

export type InvoiceStatus =
  | "Unpaid"
  | "Partially Paid"
  | "Paid"
  | "Cancelled"
  | "Overdue";

export type InvoiceTerm =
  | "First Term"
  | "Second Term"
  | "Third Term";

export interface IInvoiceItem {
  name: string;
  description?: string;
  amount: number;
}

export interface IInvoice extends Document {
  invoiceNumber: string;

  student: mongoose.Types.ObjectId;

  academicSession: mongoose.Types.ObjectId;

  class: mongoose.Types.ObjectId;

  term: InvoiceTerm;

  items: IInvoiceItem[];

  subtotal: number;

  discount: number;

  totalAmount: number;

  amountPaid: number;

  balance: number;

  dueDate?: Date;

  status: InvoiceStatus;

  notes?: string;

  createdBy?: mongoose.Types.ObjectId;

  createdAt: Date;

  updatedAt: Date;
}

const InvoiceItemSchema =
  new Schema<IInvoiceItem>(
    {
      name: {
        type: String,
        required: true,
        trim: true,
      },

      description: {
        type: String,
        trim: true,
      },

      amount: {
        type: Number,
        required: true,
        min: 0,
      },
    },
    {
      _id: true,
    },
  );

const InvoiceSchema =
  new Schema<IInvoice>(
    {
      invoiceNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true,
      },

      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
        index: true,
      },

      academicSession: {
        type: Schema.Types.ObjectId,
        ref: "AcademicSession",
        required: true,
        index: true,
      },

      class: {
        type: Schema.Types.ObjectId,
        ref: "Class",
        required: true,
        index: true,
      },

      term: {
        type: String,
        enum: [
          "First Term",
          "Second Term",
          "Third Term",
        ],
        required: true,
      },

      items: {
        type: [InvoiceItemSchema],
        default: [],
      },

      subtotal: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },

      discount: {
        type: Number,
        min: 0,
        default: 0,
      },

      totalAmount: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },

      amountPaid: {
        type: Number,
        min: 0,
        default: 0,
      },

      balance: {
        type: Number,
        min: 0,
        default: 0,
      },

      dueDate: {
        type: Date,
      },

      status: {
        type: String,
        enum: [
          "Unpaid",
          "Partially Paid",
          "Paid",
          "Cancelled",
          "Overdue",
        ],
        default: "Unpaid",
        index: true,
      },

      notes: {
        type: String,
        trim: true,
      },

      createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    },
    {
      timestamps: true,
    },
  );

/*
 * Useful indexes
 */

InvoiceSchema.index({
  student: 1,
  academicSession: 1,
  term: 1,
});

InvoiceSchema.index({
  status: 1,
  createdAt: -1,
});

InvoiceSchema.index({
  dueDate: 1,
  status: 1,
});

const Invoice: Model<IInvoice> =
  mongoose.models.Invoice ||
  mongoose.model<IInvoice>(
    "Invoice",
    InvoiceSchema,
  );

export default Invoice;