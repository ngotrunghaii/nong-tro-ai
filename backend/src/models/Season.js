import mongoose from 'mongoose';

const seasonSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    cropType: {
      type: String,
      required: true,
      enum: ['durian', 'rice', 'cassava', 'corn', 'vegetable', 'fruit', 'coffee', 'pepper', 'other'],
    },
    seasonCode: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    startDate: {
      type: Date,
      required: true,
    },
    expectedEndDate: {
      type: Date,
      required: true,
    },
    actualEndDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['planned', 'active', 'completed', 'cancelled'],
      default: 'planned',
      index: true,
    },
    expectedYield: {
      type: Number,
      default: null,
      min: 0,
    },
    yieldUnit: {
      type: String,
      enum: ['kg', 'ton', 'quintal', 'bag', 'piece', 'other'],
      default: 'kg',
    },
    estimatedBudget: {
      type: Number,
      default: 0,
      min: 0,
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
    collection: 'seasons',
    timestamps: true,
    versionKey: '__v',
    optimisticConcurrency: true,
    strict: 'throw',
    strictQuery: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        ret.version = ret.__v;
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

// Indexes
seasonSchema.index({ user: 1, cultivationArea: 1, status: 1, updatedAt: -1 });
seasonSchema.index({ user: 1, status: 1, updatedAt: -1 });
seasonSchema.index({ cultivationArea: 1, status: 1, startDate: -1 });
seasonSchema.index({ user: 1, cropType: 1, status: 1 });

// Validations
seasonSchema.pre('validate', function () {
  if (this.startDate && this.expectedEndDate) {
    if (new Date(this.expectedEndDate) < new Date(this.startDate)) {
      this.invalidate('expectedEndDate', 'Ngày kết thúc dự kiến không được nhỏ hơn ngày bắt đầu.');
    }
  }

  if (this.startDate && this.actualEndDate) {
    if (new Date(this.actualEndDate) < new Date(this.startDate)) {
      this.invalidate('actualEndDate', 'Ngày kết thúc thực tế không được nhỏ hơn ngày bắt đầu.');
    }
  }
});

const Season = mongoose.model('Season', seasonSchema);


export default Season;
