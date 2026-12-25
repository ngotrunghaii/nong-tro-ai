import mongoose from 'mongoose';

const harvestSchema = new mongoose.Schema(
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
    harvestDate: {
      type: Date,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      enum: ['kg', 'ton', 'quintal', 'bag', 'piece', 'other'],
      default: 'kg',
    },
    unitPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
    buyer: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    quality: {
      type: String,
      enum: ['excellent', 'good', 'average', 'poor', 'unknown'],
      default: 'unknown',
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'pending'],
      default: 'paid',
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
    collection: 'harvests',
    timestamps: true,
    versionKey: '__v',
    optimisticConcurrency: true,
    strict: 'throw',
    strictQuery: true,
  }
);

harvestSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    ret.version = ret.__v ?? 0;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

harvestSchema.pre('validate', function () {
  if (
    this.quantity !== undefined &&
    this.quantity !== null &&
    this.unitPrice !== undefined &&
    this.unitPrice !== null
  ) {
    this.totalRevenue = this.quantity * this.unitPrice;
  }
});

harvestSchema.index({ user: 1, cultivationArea: 1, harvestDate: -1 });
harvestSchema.index({ user: 1, paymentStatus: 1, harvestDate: -1 });
harvestSchema.index({ cultivationArea: 1, harvestDate: -1 });
harvestSchema.index({ user: 1, archivedAt: 1 });

const Harvest = mongoose.model('Harvest', harvestSchema);

export default Harvest;
