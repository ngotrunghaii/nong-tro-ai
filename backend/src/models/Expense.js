import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = [
  'fertilizer',
  'pesticide',
  'seed',
  'labor',
  'irrigation',
  'fuel',
  'equipment',
  'rent',
  'maintenance',
  'transport',
  'other',
];

export const PAYMENT_STATUSES = ['paid', 'pending'];
export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'other'];
export const CURRENCIES = ['VND'];

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
    cultivationArea: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CultivationArea',
      required: true,
      index: true,
      immutable: true,
    },
    season: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Season',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'VND',
      enum: CURRENCIES,
    },
    expenseDate: {
      type: Date,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'paid',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'cash',
    },
    supplier: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'expenses',
    timestamps: true,
    versionKey: '__v',
    optimisticConcurrency: true,
    strict: 'throw',
    strictQuery: true,
  }
);

expenseSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    ret.version = ret.__v ?? 0;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

expenseSchema.index({ user: 1, cultivationArea: 1, expenseDate: -1 });
expenseSchema.index({ user: 1, category: 1, expenseDate: -1 });
expenseSchema.index({ user: 1, paymentStatus: 1, expenseDate: -1 });
expenseSchema.index({ cultivationArea: 1, expenseDate: -1 });
expenseSchema.index({ user: 1, archivedAt: 1 });

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
