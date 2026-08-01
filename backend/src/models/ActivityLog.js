import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'USER_LOCKED',
  'USER_UNLOCKED',
  'FEEDBACK_STATUS_UPDATED',
  'FEEDBACK_RESPONDED'
];

export const ACTIVITY_TARGET_TYPES = [
  'USER',
  'FEEDBACK'
];

const activityLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    actorEmail: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      required: true,
      enum: ACTIVITY_ACTIONS,
      index: true,
    },
    targetType: {
      type: String,
      required: true,
      enum: ACTIVITY_TARGET_TYPES,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    targetName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    collection: 'activitylogs',
    timestamps: true,
    versionKey: false,
    strict: 'throw',
    strictQuery: true,
  }
);

activityLogSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  },
});

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ actor: 1, action: 1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

export default ActivityLog;
