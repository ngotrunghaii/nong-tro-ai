import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    category: {
      type: String,
      enum: ['TECHNICAL', 'ACCOUNT', 'WEATHER', 'AI_DIAGNOSIS', 'DATA', 'SUGGESTION', 'OTHER'],
      required: [true, 'Vui lòng chọn loại vấn đề']
    },
    subject: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề'],
      maxlength: [100, 'Tiêu đề không được vượt quá 100 ký tự']
    },
    message: {
      type: String,
      required: [true, 'Vui lòng nhập nội dung chi tiết'],
      maxlength: [1000, 'Nội dung không được vượt quá 1000 ký tự']
    },
    contactEmail: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
      default: 'NEW'
    },
    adminNote: {
      type: String,
      maxlength: [1000, 'Ghi chú của admin không được vượt quá 1000 ký tự']
    },
    resolvedAt: {
      type: Date
    },
    // Notification state lives on the feedback itself, so it is saved in the same write and cannot be duplicated.
    // Admins who have read this feedback. Absent on feedback sent before notifications existed.
    seenByAdmins: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: undefined,
      select: false
    },
    // Latest admin reply, and when the sender read it (null: not yet).
    repliedAt: {
      type: Date,
      select: false
    },
    replySeenAt: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.seenByAdmins;
        delete ret.repliedAt;
        delete ret.replySeenAt;
        return ret;
      }
    }
  }
);

feedbackSchema.index({ user: 1, repliedAt: -1 });
feedbackSchema.index({ createdAt: -1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

export default Feedback;
