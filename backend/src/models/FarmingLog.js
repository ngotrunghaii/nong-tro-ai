import mongoose from 'mongoose';

export const FARMING_LOG_ACTIVITY_TYPES = [
  'fertilizer',
  'watering',
  'pesticide',
  'pest_check',
  'weeding',
  'harvest',
  'note',
  'other',
];

const imageMetaSchema = new mongoose.Schema(
  {
    assetId:          { type: String },
    publicId:         { type: String },
    secureUrl:        { type: String },
    resourceType:     { type: String },
    format:           { type: String },
    bytes:            { type: Number },
    width:            { type: Number },
    height:           { type: Number },
    originalFilename: { type: String },
    uploadedAt:       { type: Date },
  },
  { _id: false }
);

const farmingLogSchema = new mongoose.Schema(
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
    activityType: {
      type: String,
      required: true,
      enum: FARMING_LOG_ACTIVITY_TYPES,
    },
    activityDate: {
      type: Date,
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 2000,
    },
    performer: {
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
    images: {
      type: [imageMetaSchema],
      default: [],
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'farminglogs',
    timestamps: true,
    versionKey: '__v',
    optimisticConcurrency: true,
    strict: 'throw',
    strictQuery: true,
  }
);

farmingLogSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    ret.version = ret.__v ?? 0;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

farmingLogSchema.index({ user: 1, cultivationArea: 1, activityDate: -1 });
farmingLogSchema.index({ user: 1, activityType: 1, activityDate: -1 });
farmingLogSchema.index({ cultivationArea: 1, activityDate: -1 });
farmingLogSchema.index({ user: 1, archivedAt: 1 });

const FarmingLog = mongoose.model('FarmingLog', farmingLogSchema);

export default FarmingLog;
